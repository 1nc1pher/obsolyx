import pool from '../config/database.js'
import { sendOrderConfirmation, sendShippingUpdate, sendOrderStatusUpdate } from '../services/emailService.js'
import { createNotification, notifyAdmins } from '../services/notificationService.js'

const DEFAULT_DELIVERY_FEE = 10
const DELIVERY_COMMISSION_RATE = 0.05

// Create order from cart using PL/SQL stored procedure
export const createOrderFromCart = async (req, res) => {
  const client = await pool.connect()
  
  try {
    const userId = parseInt(req?.user?.id ?? req?.user?.user_id ?? req?.user?.userId, 10)
    const roleName = String(req?.user?.role || '').toLowerCase()
    const isAdmin = Boolean(req?.user?.is_admin)
    const isDelivery = Boolean(req?.user?.is_delivery_man)
    if (!Number.isFinite(userId)) {
      return res.status(401).json({ message: 'User not authenticated' })
    }
    if (isAdmin || isDelivery || (roleName && roleName !== 'buyer')) {
      return res.status(403).json({ message: 'Only buyer accounts can place orders.' })
    }
    const { shipping_address_id, billing_address_id, payment_method } = req.body
    
    // Call PL/SQL stored procedure (demonstrates PL/SQL usage)
    const result = await client.query(`
      CALL process_order($1, $2, $3, $4, NULL, NULL, NULL)
    `, [userId, shipping_address_id, billing_address_id || shipping_address_id, 
        payment_method || 'cash_on_delivery'])
    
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

    const createdOrder = orderResult.rows[0]

    // Backward-compatible snapshot: if the DB procedure is still old, fill unit cost now.
    await client.query(
      `UPDATE order_items oi
       SET unit_cost_at_purchase = p.purchase_cost
       FROM products p
       WHERE oi.product_id = p.product_id
         AND oi.order_id = $1
         AND oi.unit_cost_at_purchase IS NULL`,
      [createdOrder.order_id]
    )
    
    res.status(201).json({
      message: 'Order placed successfully',
      order: createdOrder
    })

    try {
      await notifyAdmins({
        type: 'order_placed',
        title: `New order #${createdOrder.order_id}`,
        message: `A new buyer order was placed (${createdOrder.order_tracking_id || createdOrder.order_id}).`
      })
      await createNotification({
        userId,
        type: 'order_placed',
        title: `Order #${createdOrder.order_id} placed successfully`,
        message: 'Your purchase has been recorded and is now being processed.'
      })
    } catch (notifyErr) {
      console.error('Order notifications failed:', notifyErr.message)
    }

    // Send order confirmation email (non-blocking — after response)
    try {
      const order = createdOrder
      if (order) {
        const userResult = await pool.query('SELECT email FROM users WHERE user_id = $1', [userId])
        if (userResult.rows.length > 0) {
          sendOrderConfirmation({ to: userResult.rows[0].email, order })
        }
      }
    } catch (emailErr) {
      console.error('Order confirmation email failed:', emailErr.message)
    }
    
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
    const userId = Number(req.user.id)
    const isAdmin = Boolean(req.user.is_admin)
    const isDelivery = Boolean(req.user.is_delivery_man)

    let ownershipFilter = ''
    const queryParams = [id]

    if (!isAdmin && !isDelivery) {
      ownershipFilter = ' AND o.user_id = $2'
      queryParams.push(userId)
    } else if (isDelivery) {
      ownershipFilter = ' AND o.delivery_person_id = $2'
      queryParams.push(userId)
    }
    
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
          WHEN o.order_status = 'completed' THEN 'Completed & Confirmed'
          WHEN o.order_status = 'delivered' THEN 'Completed'
          WHEN o.order_status = 'cancelled' THEN 'Cancelled'
          WHEN o.order_status IN ('pending', 'processing') THEN 'In Progress'
          WHEN o.order_status = 'shipped' THEN 'In Transit'
          ELSE 'Unknown'
        END as lifecycle_stage,
        -- Delivery details
        o.delivery_person_id,
        o.delivery_fee,
        o.delivery_commission,
        o.delivery_picked_at,
        o.delivered_at,
        o.customer_confirmed_at,
        o.delivery_payment_status,
        du.first_name || ' ' || du.last_name as delivery_person_name,
        du.phone as delivery_person_phone,
        du.email as delivery_person_email,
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
          'order_item_id', oi.order_item_id,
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
      LEFT JOIN users du ON o.delivery_person_id = du.user_id
      LEFT JOIN order_items oi ON o.order_id = oi.order_id
      LEFT JOIN products prod ON oi.product_id = prod.product_id
      LEFT JOIN (
        -- Subquery to get primary image for each product
        SELECT DISTINCT ON (product_id) product_id, image_url
        FROM product_images
        ORDER BY product_id, is_primary DESC NULLS LAST, image_id
      ) pi ON prod.product_id = pi.product_id
      LEFT JOIN payments p ON o.order_id = p.order_id
      WHERE o.order_id = $1${ownershipFilter}
      GROUP BY o.order_id, sa.address_id, ba.address_id, p.payment_id, du.user_id
    `, queryParams)
    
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
        o.order_tracking_id,
        o.created_at,
        o.order_status,
        o.total_amount,
        o.subtotal,
        o.shipping_cost,
        o.tax_amount,
        o.delivery_fee,
        o.delivery_commission,
        -- CASE statement for status display
        CASE o.order_status
          WHEN 'pending' THEN 'Waiting for Confirmation'
          WHEN 'processing' THEN 'Being Prepared'
          WHEN 'shipped' THEN 'On the Way'
          WHEN 'delivered' THEN 'Successfully Delivered'
          WHEN 'completed' THEN 'Delivery Confirmed'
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
        END as can_cancel,
        (
          SELECT du.first_name || ' ' || du.last_name
          FROM users du
          WHERE du.user_id = o.delivery_person_id
        ) as delivery_person_name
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
        o.order_tracking_id,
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
          WHEN o.order_status = 'completed' THEN 'Complete'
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
        -- Delivery assignment details
        o.delivery_person_id,
        du.first_name || ' ' || du.last_name as delivery_person_name,
        o.delivery_picked_at,
        o.delivered_at,
        o.customer_confirmed_at,
        o.delivery_fee,
        o.delivery_commission,
        (COALESCE(o.delivery_fee, 0) + COALESCE(o.delivery_commission, 0)) as delivery_total_earnings,
        o.delivery_payment_status,
        -- Shipping address
        a.city || ', ' || a.state as shipping_location
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.user_id
      LEFT JOIN users du ON o.delivery_person_id = du.user_id
      LEFT JOIN order_items oi ON o.order_id = oi.order_id
      LEFT JOIN payments p ON o.order_id = p.order_id
      LEFT JOIN addresses a ON o.shipping_address_id = a.address_id
      GROUP BY o.order_id, u.user_id, u.email, u.first_name, u.last_name, u.phone, p.payment_status, p.payment_method, a.city, a.state, du.user_id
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

    const allowedStatuses = ['pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled', 'returned']
    if (!allowedStatuses.includes(String(order_status || '').toLowerCase())) {
      return res.status(400).json({ message: 'Invalid order status' })
    }

    await client.query(
      'UPDATE orders SET order_status = $1, updated_at = CURRENT_TIMESTAMP WHERE order_id = $2',
      [order_status, parseInt(id, 10)]
    )
    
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
          WHEN 'completed' THEN 'Delivery Confirmed'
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

    // Send status-specific email notification (non-blocking — after response)
    try {
      const order = updatedOrder.rows[0]
      if (order && order.email) {
        if (order_status === 'shipped') {
          // Check for shipment tracking info
          const shipment = await client.query(
            'SELECT tracking_number, carrier_name FROM shipments WHERE order_id = $1 ORDER BY created_at DESC LIMIT 1',
            [id]
          )
          sendShippingUpdate({
            to: order.email,
            order,
            trackingNumber: shipment.rows[0]?.tracking_number,
            carrierName: shipment.rows[0]?.carrier_name
          })
        } else {
          sendOrderStatusUpdate({ to: order.email, order, newStatus: order_status })
        }
      }
    } catch (emailErr) {
      console.error('Order status email failed:', emailErr.message)
    }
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
    
    // Stock restoration is handled by the database trigger on cancel.
    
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

// Delivery person: list currently unassigned pending/processing orders
export const getAvailableDeliveryOrders = async (req, res) => {
  try {
    const deliveryPersonId = req.user.id
    const result = await pool.query(`
      SELECT
        o.order_id,
        o.order_tracking_id,
        o.created_at,
        o.order_status,
        o.total_amount,
        o.delivery_fee,
        o.delivery_commission,
        (COALESCE(o.delivery_fee, 0) + COALESCE(o.delivery_commission, 0)) AS delivery_total_earnings,
        u.first_name || ' ' || u.last_name AS customer_name,
        u.phone AS customer_phone,
        a.full_name AS shipping_name,
        a.street_address,
        a.city,
        a.state,
        a.postal_code,
        (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.order_id) AS item_count
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.user_id
      LEFT JOIN addresses a ON o.shipping_address_id = a.address_id
      WHERE o.delivery_person_id = $1
        AND o.order_status IN ('pending', 'processing')
      ORDER BY o.updated_at DESC, o.created_at DESC
    `, [deliveryPersonId])

    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching available delivery orders', error: error.message })
  }
}

// Delivery person: pick an order for delivery
export const pickOrderForDelivery = async (req, res) => {
  try {
    const { id } = req.params
    const deliveryPersonId = req.user.id

    const result = await pool.query(
      `UPDATE orders
       SET delivery_person_id = $1,
           order_status = 'shipped',
           delivery_picked_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP,
           delivery_fee = CASE
             WHEN delivery_fee IS NULL OR delivery_fee <= 0 THEN GREATEST(COALESCE(shipping_cost, 0), $3)
             ELSE delivery_fee
           END,
           delivery_commission = CASE
             WHEN delivery_commission IS NULL OR delivery_commission <= 0 THEN ROUND(COALESCE(subtotal, 0) * $4, 2)
             ELSE delivery_commission
           END
       WHERE order_id = $2
         AND order_status IN ('pending', 'processing')
         AND delivery_person_id = $1
       RETURNING *`,
      [deliveryPersonId, parseInt(id, 10), DEFAULT_DELIVERY_FEE, DELIVERY_COMMISSION_RATE]
    )

    if (result.rows.length === 0) {
      return res.status(409).json({ message: 'This order is not assigned to you or is no longer ready for pickup.' })
    }

    const pickedOrder = result.rows[0]

    try {
      await createNotification({
        userId: pickedOrder.user_id,
        type: 'delivery_assigned',
        title: `Order #${pickedOrder.order_id} is out for delivery`,
        message: 'A delivery person has picked your order.'
      })
      await notifyAdmins({
        type: 'delivery_update',
        title: `Order #${pickedOrder.order_id} picked by delivery`,
        message: 'Delivery workflow has started for this order.'
      })
    } catch (notifyErr) {
      console.error('Pickup notifications failed:', notifyErr.message)
    }

    res.json({ message: 'Order picked for delivery', order: result.rows[0] })
  } catch (error) {
    res.status(500).json({ message: 'Error picking order for delivery', error: error.message })
  }
}

// Delivery person: mark assigned order as delivered
export const markOrderDeliveredByDeliveryMan = async (req, res) => {
  try {
    const { id } = req.params
    const deliveryPersonId = req.user.id

    const result = await pool.query(
      `UPDATE orders
       SET order_status = 'delivered',
           delivered_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
       WHERE order_id = $1
         AND delivery_person_id = $2
         AND order_status = 'shipped'
       RETURNING *`,
      [parseInt(id, 10), deliveryPersonId]
    )

    if (result.rows.length === 0) {
      return res.status(400).json({ message: 'Order cannot be marked delivered in its current state.' })
    }

    const deliveredOrder = result.rows[0]

    try {
      await createNotification({
        userId: deliveredOrder.user_id,
        type: 'delivery_update',
        title: `Order #${deliveredOrder.order_id} marked delivered`,
        message: 'Please confirm handover in your order details page.'
      })
      await notifyAdmins({
        type: 'delivery_update',
        title: `Delivery marked complete for Order #${deliveredOrder.order_id}`,
        message: 'Waiting for buyer confirmation.'
      })
    } catch (notifyErr) {
      console.error('Delivered notifications failed:', notifyErr.message)
    }

    res.json({ message: 'Order marked as delivered', order: result.rows[0] })
  } catch (error) {
    res.status(500).json({ message: 'Error marking order delivered', error: error.message })
  }
}

// Delivery person: own dashboard recordings and payment summary
export const getDeliveryDashboard = async (req, res) => {
  try {
    const deliveryPersonId = req.user.id

    const [summaryResult, assignedResult] = await Promise.all([
      pool.query(
        `SELECT
          COUNT(*) FILTER (WHERE delivery_person_id = $1) AS total_assigned,
          COUNT(*) FILTER (WHERE delivery_person_id = $1 AND order_status = 'shipped') AS in_transit,
          COUNT(*) FILTER (WHERE delivery_person_id = $1 AND order_status = 'delivered') AS delivered_waiting_confirmation,
          COUNT(*) FILTER (WHERE delivery_person_id = $1 AND order_status = 'completed') AS completed,
          COALESCE(SUM(CASE WHEN delivery_person_id = $1 AND order_status = 'completed' THEN COALESCE(delivery_fee, 0) ELSE 0 END), 0) AS earnings_delivery_fees,
          COALESCE(SUM(CASE WHEN delivery_person_id = $1 AND order_status = 'completed' THEN COALESCE(delivery_commission, 0) ELSE 0 END), 0) AS earnings_commission,
          COALESCE(SUM(CASE WHEN delivery_person_id = $1 AND order_status = 'completed' THEN COALESCE(delivery_fee, 0) + COALESCE(delivery_commission, 0) ELSE 0 END), 0) AS earnings_completed
        FROM orders`,
        [deliveryPersonId]
      ),
      pool.query(
        `SELECT
          o.order_id,
          o.order_tracking_id,
          o.order_status,
          o.total_amount,
          o.delivery_fee,
          o.delivery_commission,
          (COALESCE(o.delivery_fee, 0) + COALESCE(o.delivery_commission, 0)) AS delivery_total_earnings,
          o.delivery_picked_at,
          o.delivered_at,
          o.customer_confirmed_at,
          u.first_name || ' ' || u.last_name AS customer_name,
          a.full_name AS shipping_name,
          a.street_address,
          a.city,
          a.state,
          a.postal_code,
          (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.order_id) AS item_count
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.user_id
        LEFT JOIN addresses a ON o.shipping_address_id = a.address_id
        WHERE o.delivery_person_id = $1
          AND o.order_status IN ('pending', 'processing', 'shipped')
        ORDER BY o.updated_at DESC, o.created_at DESC`,
        [deliveryPersonId]
      )
    ])

    res.json({
      summary: summaryResult.rows[0],
      deliveries: assignedResult.rows
    })
  } catch (error) {
    res.status(500).json({ message: 'Error fetching delivery dashboard', error: error.message })
  }
}

// Admin: list delivery personnel and pending assignment workload
export const getDeliveryMenWorkload = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        u.user_id,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        COALESCE(order_work.pending_order_assignments, 0) AS pending_order_assignments,
        COALESCE(return_work.pending_return_assignments, 0) AS pending_return_assignments,
        COALESCE(order_work.pending_order_assignments, 0) + COALESCE(return_work.pending_return_assignments, 0) AS total_pending_assignments
      FROM users u
      JOIN roles r ON u.role_id = r.role_id
      LEFT JOIN (
        SELECT
          o.delivery_person_id,
          COUNT(*)::int AS pending_order_assignments
        FROM orders o
        WHERE o.delivery_person_id IS NOT NULL
          AND o.order_status IN ('pending', 'processing', 'shipped')
        GROUP BY o.delivery_person_id
      ) order_work ON order_work.delivery_person_id = u.user_id
      LEFT JOIN (
        SELECT
          rt.delivery_person_id,
          COUNT(*)::int AS pending_return_assignments
        FROM returns rt
        WHERE rt.delivery_person_id IS NOT NULL
          AND rt.return_status IN ('assigned', 'pickup_in_progress', 'replacement_assigned', 'replacement_pickup_in_progress')
        GROUP BY rt.delivery_person_id
      ) return_work ON return_work.delivery_person_id = u.user_id
      WHERE r.role_name = 'delivery_man'
      ORDER BY total_pending_assignments ASC, u.first_name ASC, u.last_name ASC
    `)

    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching delivery workload', error: error.message })
  }
}

// Admin: list orders waiting for delivery assignment
export const getOrdersPendingAssignment = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.order_id,
        o.order_tracking_id,
        o.created_at,
        o.order_status,
        o.total_amount,
        o.delivery_fee,
        o.delivery_commission,
        u.first_name || ' ' || u.last_name AS customer_name,
        u.email AS customer_email,
        a.full_name AS shipping_name,
        a.street_address,
        a.city,
        a.state,
        a.postal_code,
        (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.order_id) AS item_count
      FROM orders o
      LEFT JOIN users u ON u.user_id = o.user_id
      LEFT JOIN addresses a ON a.address_id = o.shipping_address_id
      WHERE o.delivery_person_id IS NULL
        AND o.order_status IN ('pending', 'processing')
      ORDER BY o.created_at ASC
    `)

    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching pending order assignments', error: error.message })
  }
}

// Admin: assign order to a delivery person
export const assignOrderToDeliveryMan = async (req, res) => {
  const client = await pool.connect()

  try {
    const { id } = req.params
    const { delivery_person_id } = req.body
    const orderId = parseInt(id, 10)
    const deliveryPersonId = parseInt(delivery_person_id, 10)

    if (!Number.isFinite(orderId) || !Number.isFinite(deliveryPersonId)) {
      return res.status(400).json({ message: 'Valid order ID and delivery_person_id are required' })
    }

    await client.query('BEGIN')

    const deliveryUser = await client.query(
      `SELECT u.user_id, u.first_name, u.last_name
       FROM users u
       JOIN roles r ON u.role_id = r.role_id
       WHERE u.user_id = $1 AND r.role_name = 'delivery_man'
       LIMIT 1`,
      [deliveryPersonId]
    )

    if (deliveryUser.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Delivery person not found' })
    }

    const assignResult = await client.query(
      `UPDATE orders
       SET delivery_person_id = $1,
           order_status = CASE WHEN order_status = 'pending' THEN 'processing' ELSE order_status END,
           updated_at = CURRENT_TIMESTAMP,
           delivery_fee = CASE
             WHEN delivery_fee IS NULL OR delivery_fee <= 0 THEN GREATEST(COALESCE(shipping_cost, 0), $3)
             ELSE delivery_fee
           END,
           delivery_commission = CASE
             WHEN delivery_commission IS NULL OR delivery_commission <= 0 THEN ROUND(COALESCE(subtotal, 0) * $4, 2)
             ELSE delivery_commission
           END
       WHERE order_id = $2
         AND order_status IN ('pending', 'processing')
       RETURNING *`,
      [deliveryPersonId, orderId, DEFAULT_DELIVERY_FEE, DELIVERY_COMMISSION_RATE]
    )

    if (assignResult.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(409).json({ message: 'Order is not eligible for assignment in its current state' })
    }

    const order = assignResult.rows[0]
    await client.query('COMMIT')

    try {
      await createNotification({
        userId: deliveryPersonId,
        type: 'delivery_assigned',
        title: `New order assignment #${order.order_id}`,
        message: `Order ${order.order_tracking_id || order.order_id} has been assigned to you.`
      })
    } catch (notifyErr) {
      console.error('Order assignment notification failed:', notifyErr.message)
    }

    res.json({
      message: 'Order assigned successfully',
      order,
      delivery_person: deliveryUser.rows[0]
    })
  } catch (error) {
    await client.query('ROLLBACK')
    res.status(500).json({ message: 'Error assigning order', error: error.message })
  } finally {
    client.release()
  }
}

// Customer: confirm delivered order was received
export const confirmOrderDelivery = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.user.id

    const result = await pool.query(
      `UPDATE orders
       SET order_status = 'completed',
           customer_confirmed_at = CURRENT_TIMESTAMP,
           delivery_payment_status = 'ready',
           updated_at = CURRENT_TIMESTAMP
       WHERE order_id = $1
         AND user_id = $2
         AND order_status = 'delivered'
       RETURNING *`,
      [parseInt(id, 10), userId]
    )

    if (result.rows.length === 0) {
      return res.status(400).json({ message: 'Order is not ready for customer confirmation.' })
    }

    const confirmedOrder = result.rows[0]

    try {
      if (confirmedOrder.delivery_person_id) {
        await createNotification({
          userId: confirmedOrder.delivery_person_id,
          type: 'delivery_completed',
          title: `Buyer confirmed Order #${confirmedOrder.order_id}`,
          message: `Task completed. Earnings ready: $${(Number(confirmedOrder.delivery_fee || 0) + Number(confirmedOrder.delivery_commission || 0)).toFixed(2)}`
        })
      }
      await notifyAdmins({
        type: 'delivery_completed',
        title: `Order #${confirmedOrder.order_id} fully completed`,
        message: 'Buyer confirmed delivery handover to admin.'
      })
      await createNotification({
        userId,
        type: 'delivery_completed',
        title: `Order #${confirmedOrder.order_id} confirmation received`,
        message: 'Thanks for confirming handover.'
      })
    } catch (notifyErr) {
      console.error('Confirmation notifications failed:', notifyErr.message)
    }

    res.json({ message: 'Delivery confirmed successfully', order: result.rows[0] })
  } catch (error) {
    res.status(500).json({ message: 'Error confirming delivery', error: error.message })
  }
}
