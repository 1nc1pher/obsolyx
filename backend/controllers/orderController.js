import pool from '../config/database.js'
import { incrementCouponUsage } from './couponController.js'

// Create order from cart using PL/SQL stored procedure
export const createOrderFromCart = async (req, res) => {
  const client = await pool.connect()
  
  try {
    const userId = req.user.id // From JWT token
    const { shipping_address_id, billing_address_id, payment_method, coupon_code } = req.body
    
    // Call PL/SQL stored procedure (demonstrates PL/SQL usage)
    const result = await client.query(`
      CALL process_order($1, $2, $3, $4, NULL, NULL, $5)
    `, [userId, shipping_address_id, billing_address_id || shipping_address_id, 
        payment_method || 'cash_on_delivery', coupon_code || null])
    
    // Get the created order ID from the procedure output
    // Since PostgreSQL CALL doesn't return values directly, we fetch the latest order
    const orderResult = await client.query(`
      SELECT 
        o.*,
        -- Advanced SQL: CASE statement for order priority
        CASE 
          WHEN o.total_amount > 500 THEN 'High Priority'
          WHEN o.total_amount > 100 THEN 'Medium Priority'
          ELSE 'Normal Priority'
        END as priority,
        -- Subquery to get total items
        (SELECT COUNT(*) FROM order_items WHERE order_id = o.order_id) as item_count,
        -- JOIN with address details
        a.street_address, a.city, a.state, a.postal_code, a.full_name,
        -- Aggregate order items using JSON
        (
          SELECT json_agg(json_build_object(
            'product_id', oi.product_id,
            'name', oi.product_name,
            'quantity', oi.quantity,
            'unit_price', oi.unit_price,
            'total_price', oi.total_price,
            -- Using PL/SQL function to get stock status
            'stock_status', get_stock_status(oi.product_id)
          ))
          FROM order_items oi
          WHERE oi.order_id = o.order_id
        ) as items
      FROM orders o
      LEFT JOIN addresses a ON o.shipping_address_id = a.address_id
      WHERE o.user_id = $1
      ORDER BY o.created_at DESC
      LIMIT 1
    `, [userId])
    
    res.status(201).json({
      message: 'Order placed successfully',
      order: orderResult.rows[0]
    })
    
  } catch (error) {
    console.error('Error creating order:', error)
    res.status(500).json({ message: error.message || 'Error creating order' })
  } finally {
    client.release()
  }
}

// Get order by ID with full details using advanced SQL (JOINs, CASE, subqueries)
export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params
    
    // Advanced SQL: Multiple JOINs, CASE statements, subqueries, aggregate functions
    const orderResult = await pool.query(`
      SELECT 
        o.*,
        -- CASE statement for order priority classification
        CASE 
          WHEN o.total_amount > 500 THEN 'High Priority'
          WHEN o.total_amount > 100 THEN 'Medium Priority'
          ELSE 'Normal Priority'
        END as priority_level,
        -- CASE statement for order lifecycle stage
        CASE 
          WHEN o.order_status = 'delivered' THEN 'Completed'
          WHEN o.order_status = 'cancelled' THEN 'Cancelled'
          WHEN o.order_status IN ('pending', 'processing') THEN 'In Progress'
          WHEN o.order_status = 'shipped' THEN 'In Transit'
          ELSE 'Unknown'
        END as lifecycle_stage,
        -- Shipping address details with JOIN
        sa.street_address || ', ' || sa.city || ', ' || sa.state || ' ' || sa.postal_code as full_shipping_address,
        sa.full_name as shipping_name,
        sa.phone as shipping_phone,
        -- Billing address details with JOIN
        ba.street_address as billing_street,
        ba.city as billing_city,
        ba.state as billing_state,
        -- Payment details with LEFT JOIN
        p.payment_method,
        p.payment_status,
        -- Subquery to calculate savings
        (
          SELECT COALESCE(SUM(
            (prod.base_price * prod.discount_percentage / 100) * oi2.quantity
          ), 0)
          FROM order_items oi2
          JOIN products prod ON oi2.product_id = prod.product_id
          WHERE oi2.order_id = o.order_id
        ) as total_savings,
        -- Aggregate order items with images using json_agg
        json_agg(json_build_object(
          'product_id', oi.product_id,
          'name', oi.product_name,
          'quantity', oi.quantity,
          'unit_price', oi.unit_price,
          'total_price', oi.total_price,
          'image_url', COALESCE(pi.image_url, 'https://via.placeholder.com/200'),
          'stock_status', get_stock_status(oi.product_id)
        )) as items
      FROM orders o
      LEFT JOIN addresses sa ON o.shipping_address_id = sa.address_id
      LEFT JOIN addresses ba ON o.billing_address_id = ba.address_id
      LEFT JOIN order_items oi ON o.order_id = oi.order_id
      LEFT JOIN products prod ON oi.product_id = prod.product_id
      LEFT JOIN (
        -- Subquery to get primary image for each product
        SELECT DISTINCT ON (product_id) product_id, image_url
        FROM product_images
        ORDER BY product_id, is_primary DESC NULLS LAST, image_id
      ) pi ON prod.product_id = pi.product_id
      LEFT JOIN payments p ON o.order_id = p.order_id
      WHERE o.order_id = $1
      GROUP BY o.order_id, sa.address_id, ba.address_id, p.payment_id
    `, [id])
    
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' })
    }
    
    res.json(orderResult.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error fetching order', error: error.message })
  }
}

// Get all orders for a user with advanced SQL (CASE, subqueries)
export const getUserOrders = async (req, res) => {
  try {
    const userId = req.user.id
    
    // Advanced SQL: CASE statements, subqueries, aggregates
    const result = await pool.query(`
      SELECT 
        o.order_id,
        o.created_at,
        o.order_status,
        o.total_amount,
        o.subtotal,
        o.shipping_cost,
        o.tax_amount,
        -- CASE statement for status display
        CASE o.order_status
          WHEN 'pending' THEN 'Waiting for Confirmation'
          WHEN 'processing' THEN 'Being Prepared'
          WHEN 'shipped' THEN 'On the Way'
          WHEN 'delivered' THEN 'Successfully Delivered'
          WHEN 'cancelled' THEN 'Order Cancelled'
          WHEN 'returned' THEN 'Order Returned'
          ELSE 'Status Unknown'
        END as status_description,
        -- Aggregate item count
        COUNT(oi.order_item_id) as item_count,
        -- Subquery to get primary product image from first item
        (
          SELECT pi.image_url
          FROM order_items oi2
          JOIN products p ON oi2.product_id = p.product_id
          LEFT JOIN product_images pi ON p.product_id = pi.product_id
          WHERE oi2.order_id = o.order_id
          ORDER BY oi2.order_item_id
          LIMIT 1
        ) as first_item_image,
        -- Subquery to check if order can be cancelled
        CASE 
          WHEN o.order_status IN ('pending', 'processing') THEN true
          ELSE false
        END as can_cancel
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

// Get all orders (admin only) with advanced SQL (JOINs, CASE, window functions)
export const getAllOrders = async (req, res) => {
  try {
    // Advanced SQL: Multiple JOINs, CASE, subqueries, aggregates, window functions concept
    const result = await pool.query(`
      SELECT 
        o.order_id,
        o.created_at,
        o.order_status,
        o.total_amount,
        -- Customer details with JOIN
        u.email,
        u.first_name || ' ' || u.last_name as customer_name,
        u.phone as customer_phone,
        -- CASE statement for order value categorization
        CASE 
          WHEN o.total_amount >= 500 THEN 'High Value'
          WHEN o.total_amount >= 100 THEN 'Medium Value'
          ELSE 'Low Value'
        END as order_value_category,
        -- CASE statement for fulfillment stage
        CASE 
          WHEN o.order_status = 'delivered' THEN 'Complete'
          WHEN o.order_status = 'cancelled' THEN 'Cancelled'
          WHEN o.order_status = 'returned' THEN 'Returned'
          ELSE 'Active'
        END as fulfillment_stage,
        -- Aggregate item count
        COUNT(oi.order_item_id) as item_count,
        -- Subquery to get total items quantity
        (SELECT SUM(oi2.quantity) FROM order_items oi2 WHERE oi2.order_id = o.order_id) as total_items_qty,
        -- Payment status from JOIN
        COALESCE(p.payment_status, 'pending') as payment_status,
        p.payment_method,
        -- Shipping address
        a.city || ', ' || a.state as shipping_location
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.user_id
      LEFT JOIN order_items oi ON o.order_id = oi.order_id
      LEFT JOIN payments p ON o.order_id = p.order_id
      LEFT JOIN addresses a ON o.shipping_address_id = a.address_id
      GROUP BY o.order_id, u.user_id, u.email, u.first_name, u.last_name, u.phone, p.payment_status, p.payment_method, a.city, a.state
      ORDER BY o.created_at DESC
    `)
    
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching orders', error: error.message })
  }
}

// Update order status (admin only) using PL/SQL stored procedure
export const updateOrderStatus = async (req, res) => {
  const client = await pool.connect()
  
  try {
    const { id } = req.params
    const { order_status } = req.body
    
    // Use PL/SQL stored procedure for validation and update
    const result = await client.query(`
      DO $$
      DECLARE
        v_success BOOLEAN;
        v_message VARCHAR;
      BEGIN
        CALL update_order_status($1, $2, v_success, v_message);
        IF NOT v_success THEN
          RAISE EXCEPTION '%', v_message;
        END IF;
      END $$;
    `, [parseInt(id), order_status])
    
    // Fetch updated order with advanced SQL
    const updatedOrder = await client.query(`
      SELECT 
        o.*,
        -- CASE statement for status description
        CASE o.order_status
          WHEN 'pending' THEN 'Order Placed'
          WHEN 'processing' THEN 'Preparing Your Order'
          WHEN 'shipped' THEN 'Out for Delivery'
          WHEN 'delivered' THEN 'Order Delivered'
          WHEN 'cancelled' THEN 'Order Cancelled'
          ELSE 'Status Updated'
        END as status_message,
        -- JOIN with user details
        u.email,
        u.first_name || ' ' || u.last_name as customer_name,
        -- Subquery for item count
        (SELECT COUNT(*) FROM order_items WHERE order_id = o.order_id) as item_count
      FROM orders o
      JOIN users u ON o.user_id = u.user_id
      WHERE o.order_id = $1
    `, [id])
    
    if (updatedOrder.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' })
    }
    
    res.json({ 
      message: 'Order status updated successfully',
      order: updatedOrder.rows[0]
    })
  } catch (error) {
    res.status(500).json({ message: 'Error updating order', error: error.message })
  } finally {
    client.release()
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
