import pool from '../config/database.js'
import { incrementCouponUsage } from './couponController.js'

// Create order from cart
export const createOrderFromCart = async (req, res) => {
  const client = await pool.connect()
  
  try {
    const userId = req.user.id // From JWT token
    const { shipping_address_id, billing_address_id, payment_method, coupon_code } = req.body
    
    await client.query('BEGIN')
    
    // Get user's cart
    const cartResult = await client.query(
      'SELECT cart_id FROM shopping_cart WHERE user_id = $1',
      [userId]
    )
    
    if (cartResult.rows.length === 0) {
      return res.status(404).json({ message: 'Cart not found' })
    }
    
    const cart_id = cartResult.rows[0].cart_id
    
    // Get cart items with product details
    const itemsResult = await client.query(`
      SELECT ci.*, p.name, p.base_price, p.discount_percentage, p.stock_quantity
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.product_id
      WHERE ci.cart_id = $1
    `, [cart_id])
    
    if (itemsResult.rows.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' })
    }
    
    const items = itemsResult.rows
    
    // Calculate totals
    let subtotal = 0
    for (const item of items) {
      // Check stock availability
      if (item.stock_quantity < item.quantity) {
        throw new Error(`Insufficient stock for ${item.name}`)
      }
      
      const price = parseFloat(item.base_price)
      const discount = parseFloat(item.discount_percentage) || 0
      const itemTotal = price * (1 - discount / 100) * item.quantity
      subtotal += itemTotal
    }
    
    const shipping_cost = subtotal > 100 ? 0 : 10 // Free shipping over $100
    const tax_amount = subtotal * 0.1 // 10% tax
    
    // Apply coupon if provided
    let discount_amount = 0
    let coupon_id = null
    
    if (coupon_code) {
      const couponResult = await client.query(
        `SELECT * FROM coupons WHERE code = $1 AND is_active = true`,
        [coupon_code.toUpperCase()]
      )
      
      if (couponResult.rows.length > 0) {
        const coupon = couponResult.rows[0]
        const now = new Date()
        
        // Validate coupon
        const isValid = 
          (!coupon.start_date || new Date(coupon.start_date) <= now) &&
          (!coupon.end_date || new Date(coupon.end_date) >= now) &&
          subtotal >= parseFloat(coupon.minimum_order_amount) &&
          (!coupon.max_uses || coupon.used_count < coupon.max_uses)
        
        if (isValid) {
          coupon_id = coupon.coupon_id
          if (coupon.discount_type === 'percentage') {
            discount_amount = (subtotal * parseFloat(coupon.discount_value)) / 100
          } else if (coupon.discount_type === 'fixed') {
            discount_amount = parseFloat(coupon.discount_value)
          }
        }
      }
    }
    
    const total_amount = subtotal + shipping_cost + tax_amount - discount_amount
    
    // Create order
    const orderResult = await client.query(
      `INSERT INTO orders (user_id, shipping_address_id, billing_address_id, order_status, subtotal, shipping_cost, tax_amount, total_amount) 
       VALUES ($1, $2, $3, 'pending', $4, $5, $6, $7) RETURNING *`,
      [userId, shipping_address_id, billing_address_id || shipping_address_id, subtotal, shipping_cost, tax_amount, total_amount]
    )
    
    const order = orderResult.rows[0]
    const order_id = order.order_id
    
    // Create order items and update stock
    for (const item of items) {
      const price = parseFloat(item.base_price)
      const discount = parseFloat(item.discount_percentage) || 0
      const unit_price = price * (1 - discount / 100)
      const total_price = unit_price * item.quantity
      
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, total_price) 
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [order_id, item.product_id, item.name, item.quantity, unit_price, total_price]
      )
      
      // Update product stock
      await client.query(
        'UPDATE products SET stock_quantity = stock_quantity - $1 WHERE product_id = $2',
        [item.quantity, item.product_id]
      )
    }
    
    // Clear cart
    await client.query('DELETE FROM cart_items WHERE cart_id = $1', [cart_id])
    
    // Increment coupon usage if applied
    if (coupon_code && coupon_id) {
      await incrementCouponUsage(coupon_code)
    }
    
    // Create payment record with Cash on Delivery
    await client.query(
      `INSERT INTO payments (order_id, payment_method, payment_status, amount) 
       VALUES ($1, $2, 'pending', $3)`,
      [order_id, payment_method || 'cash_on_delivery', total_amount]
    )
    
    await client.query('COMMIT')
    
    // Fetch complete order details
    const completeOrder = await client.query(`
      SELECT o.*, 
             json_agg(json_build_object(
               'product_id', oi.product_id,
               'name', oi.product_name,
               'quantity', oi.quantity,
               'unit_price', oi.unit_price,
               'total_price', oi.total_price
             )) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.order_id = oi.order_id
      WHERE o.order_id = $1
      GROUP BY o.order_id
    `, [order_id])
    
    res.status(201).json({
      message: 'Order placed successfully',
      order: completeOrder.rows[0]
    })
    
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Error creating order:', error)
    res.status(500).json({ message: error.message || 'Error creating order' })
  } finally {
    client.release()
  }
}

// Get order by ID with full details
export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params
    
    const orderResult = await pool.query(`
      SELECT o.*, 
             sa.street_address as shipping_street, sa.city as shipping_city, sa.state as shipping_state, 
             sa.postal_code as shipping_postal, sa.full_name as shipping_name, sa.phone as shipping_phone,
             p.payment_method, p.payment_status,
             json_agg(json_build_object(
               'product_id', oi.product_id,
               'name', oi.product_name,
               'quantity', oi.quantity,
               'unit_price', oi.unit_price,
               'total_price', oi.total_price,
               'image_url', pi.image_url
             )) as items
      FROM orders o
      LEFT JOIN addresses sa ON o.shipping_address_id = sa.address_id
      LEFT JOIN order_items oi ON o.order_id = oi.order_id
      LEFT JOIN products prod ON oi.product_id = prod.product_id
      LEFT JOIN product_images pi ON prod.product_id = pi.product_id AND pi.is_primary = true
      LEFT JOIN payments p ON o.order_id = p.order_id
      WHERE o.order_id = $1
      GROUP BY o.order_id, sa.address_id, p.payment_id
    `, [id])
    
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' })
    }
    
    res.json(orderResult.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error fetching order', error: error.message })
  }
}

// Get all orders for a user
export const getUserOrders = async (req, res) => {
  try {
    const userId = req.user.id
    
    const result = await pool.query(`
      SELECT o.*, COUNT(oi.order_item_id) as item_count
      FROM orders o
      LEFT JOIN order_items oi ON o.order_id = oi.order_id
      WHERE o.user_id = $1
      GROUP BY o.order_id
      ORDER BY o.created_at DESC
    `, [userId])
    
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching orders', error: error.message })
  }
}

// Get all orders (admin only)
export const getAllOrders = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT o.*, u.email, u.first_name, u.last_name, COUNT(oi.order_item_id) as item_count
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.user_id
      LEFT JOIN order_items oi ON o.order_id = oi.order_id
      GROUP BY o.order_id, u.user_id
      ORDER BY o.created_at DESC
    `)
    
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching orders', error: error.message })
  }
}

// Update order status (admin only)
export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params
    const { order_status } = req.body
    
    const result = await pool.query(
      'UPDATE orders SET order_status = $1, updated_at = CURRENT_TIMESTAMP WHERE order_id = $2 RETURNING *',
      [order_status, id]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' })
    }
    
    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error updating order', error: error.message })
  }
}

// Cancel order (user can cancel their own order if pending/processing)
export const cancelOrder = async (req, res) => {
  const client = await pool.connect()
  
  try {
    const { id } = req.params
    const userId = req.user.id
    
    await client.query('BEGIN')
    
    // Get order details and verify ownership
    const orderResult = await client.query(
      'SELECT * FROM orders WHERE order_id = $1',
      [id]
    )
    
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' })
    }
    
    const order = orderResult.rows[0]
    
    // Verify user owns this order
    if (order.user_id !== userId) {
      return res.status(403).json({ message: 'Unauthorized to cancel this order' })
    }
    
    // Check if order can be cancelled (only pending or processing)
    if (!['pending', 'processing'].includes(order.order_status.toLowerCase())) {
      return res.status(400).json({ 
        message: `Cannot cancel order with status: ${order.order_status}. Only pending or processing orders can be cancelled.` 
      })
    }
    
    // Get order items to restore stock
    const itemsResult = await client.query(
      'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
      [id]
    )
    
    // Restore stock for each item
    for (const item of itemsResult.rows) {
      await client.query(
        'UPDATE products SET stock_quantity = stock_quantity + $1 WHERE product_id = $2',
        [item.quantity, item.product_id]
      )
    }
    
    // Update order status to cancelled
    const updateResult = await client.query(
      'UPDATE orders SET order_status = $1, updated_at = CURRENT_TIMESTAMP WHERE order_id = $2 RETURNING *',
      ['cancelled', id]
    )
    
    // Update payment status
    await client.query(
      'UPDATE payments SET payment_status = $1 WHERE order_id = $2',
      ['cancelled', id]
    )
    
    await client.query('COMMIT')
    
    res.json({
      message: 'Order cancelled successfully',
      order: updateResult.rows[0]
    })
    
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Error cancelling order:', error)
    res.status(500).json({ message: 'Error cancelling order', error: error.message })
  } finally {
    client.release()
  }
}
