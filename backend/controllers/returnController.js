import pool from '../config/database.js'
import { createNotification, notifyAdmins } from '../services/notificationService.js'

const ADMIN_RETURN_ACTIONS = ['cancel_delivery', 'replace_product']
const RETURN_REQUEST_WINDOW_HOURS = 72
const OPEN_RETURN_STATUSES = [
  'requested',
  'in_review',
  'assigned',
  'pickup_in_progress',
  'delivered_to_admin',
  'replacement_pending_assignment',
  'replacement_assigned',
  'replacement_pickup_in_progress',
  'replacement_delivered'
]

const calculateLineAmount = (row) => {
  const qty = Number(row?.quantity || 0)
  const unitPrice = Number(row?.unit_price || 0)
  if (qty > 0 && unitPrice > 0) {
    return qty * unitPrice
  }
  return Number(row?.total_price || 0)
}

// Buyer: create return request with message to admin
export const createReturn = async (req, res) => {
  const client = await pool.connect()

  try {
    const userId = req.user.id
    const { order_id, customer_message, return_reason, items } = req.body

    if (!order_id) {
      return res.status(400).json({ message: 'order_id is required' })
    }

    const buyerMessage = (customer_message || return_reason || '').trim()
    if (!buyerMessage) {
      return res.status(400).json({ message: 'Please provide a return message for admin review' })
    }

    await client.query('BEGIN')

    const orderResult = await client.query(
      `SELECT order_id, user_id, order_status, order_tracking_id, created_at, delivered_at, customer_confirmed_at
       FROM orders
       WHERE order_id = $1`,
      [order_id]
    )

    if (orderResult.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Order not found' })
    }

    const order = orderResult.rows[0]
    if (Number(order.user_id) !== Number(userId)) {
      await client.query('ROLLBACK')
      return res.status(403).json({ message: 'You can only request returns for your own orders' })
    }

    const returnWindowStart = order.delivered_at || order.customer_confirmed_at || order.created_at
    const returnWindowStartAt = new Date(returnWindowStart)
    const hoursSinceReturnWindowStart = (Date.now() - returnWindowStartAt.getTime()) / (1000 * 60 * 60)
    if (!Number.isFinite(hoursSinceReturnWindowStart) || hoursSinceReturnWindowStart > RETURN_REQUEST_WINDOW_HOURS) {
      await client.query('ROLLBACK')
      return res.status(400).json({
        message: `Return request window expired. You can request a return within ${RETURN_REQUEST_WINDOW_HOURS} hours of delivery.`
      })
    }

    const existingOpen = await client.query(
      `SELECT return_id
       FROM returns
       WHERE order_id = $1
         AND return_status = ANY($2::text[])
       LIMIT 1`,
      [order_id, OPEN_RETURN_STATUSES]
    )

    if (existingOpen.rows.length > 0) {
      await client.query('ROLLBACK')
      return res.status(409).json({ message: 'A return request is already open for this order' })
    }

    if (!Array.isArray(items) || items.length === 0) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: 'Please select at least one order item to return.' })
    }

    const orderItemsResult = await client.query(
      `SELECT order_item_id, quantity
       FROM order_items
       WHERE order_id = $1`,
      [order_id]
    )

    const purchasableQtyMap = new Map(
      orderItemsResult.rows.map((row) => [Number(row.order_item_id), Number(row.quantity)])
    )

    if (purchasableQtyMap.size === 0) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: 'No order items found for this order.' })
    }

    const normalizedItems = []
    const seenOrderItems = new Set()

    for (const item of items) {
      const orderItemId = Number(item?.order_item_id)
      const requestedQty = Number(item?.quantity)

      if (!Number.isFinite(orderItemId) || !Number.isFinite(requestedQty)) {
        await client.query('ROLLBACK')
        return res.status(400).json({ message: 'Each selected return item must include valid order_item_id and quantity.' })
      }

      if (requestedQty < 1) {
        await client.query('ROLLBACK')
        return res.status(400).json({ message: 'Requested return quantity must be at least 1.' })
      }

      if (seenOrderItems.has(orderItemId)) {
        await client.query('ROLLBACK')
        return res.status(400).json({ message: `Duplicate return item selected for order_item_id ${orderItemId}.` })
      }

      if (!purchasableQtyMap.has(orderItemId)) {
        await client.query('ROLLBACK')
        return res.status(400).json({ message: `Selected item ${orderItemId} does not belong to this order.` })
      }

      const maxPurchasedQty = Number(purchasableQtyMap.get(orderItemId) || 0)
      if (requestedQty > maxPurchasedQty) {
        await client.query('ROLLBACK')
        return res.status(400).json({
          message: `Requested quantity ${requestedQty} exceeds purchased quantity ${maxPurchasedQty} for item ${orderItemId}.`
        })
      }

      seenOrderItems.add(orderItemId)
      normalizedItems.push({
        order_item_id: orderItemId,
        quantity: requestedQty,
        reason: item?.reason || buyerMessage,
        condition: item?.condition || 'reported_rotten'
      })
    }

    const returnResult = await client.query(
      `INSERT INTO returns (
         order_id,
         requested_by,
         return_reason,
         customer_message,
         return_status,
         admin_action
       )
       VALUES ($1, $2, $3, $4, 'requested', 'pending')
       RETURNING *`,
      [order_id, userId, buyerMessage, buyerMessage]
    )

    const returnId = returnResult.rows[0].return_id

    if (normalizedItems.length > 0) {
      for (const item of normalizedItems) {
        await client.query(
          `INSERT INTO return_items (return_id, order_item_id, requested_quantity, reason, condition)
           VALUES ($1, $2, $3, $4, $5)`,
          [returnId, item.order_item_id, item.quantity, item.reason, item.condition]
        )
      }
    }

    await client.query('COMMIT')

    await notifyAdmins({
      type: 'return_requested',
      title: `Return requested for Order #${order.order_id}`,
      message: `Buyer message: ${buyerMessage}`
    })

    await createNotification({
      userId,
      type: 'return_requested',
      title: `Return request submitted for Order #${order.order_id}`,
      message: 'Your message has been sent to admin. We will update you soon.'
    })

    res.status(201).json(returnResult.rows[0])
  } catch (error) {
    await client.query('ROLLBACK')
    res.status(500).json({ message: 'Error creating return', error: error.message })
  } finally {
    client.release()
  }
}

// Shared helper to enforce access control for a return row
const canAccessReturn = (user, row) => {
  if (!row) return false
  if (user?.is_admin) return true
  if (Number(row.buyer_user_id) === Number(user?.id)) return true
  if (user?.is_delivery_man && Number(row.return_delivery_person_id) === Number(user?.id)) return true
  return false
}

// Get return by ID
export const getReturnById = async (req, res) => {
  try {
    const { returnId } = req.params

    const returnResult = await pool.query(
      `SELECT r.*, o.user_id AS buyer_user_id, r.delivery_person_id AS return_delivery_person_id
       FROM returns r
       JOIN orders o ON r.order_id = o.order_id
       WHERE r.return_id = $1`,
      [returnId]
    )

    if (returnResult.rows.length === 0) {
      return res.status(404).json({ message: 'Return not found' })
    }

    const returnRow = returnResult.rows[0]
    if (!canAccessReturn(req.user, returnRow)) {
      return res.status(403).json({ message: 'Unauthorized to view this return' })
    }

    const itemsResult = await pool.query(
      `SELECT
         ri.return_item_id,
         ri.return_id,
         ri.order_item_id,
         COALESCE(ri.requested_quantity, 1) AS requested_quantity,
         ri.reason,
         ri.condition,
         ri.created_at,
         oi.quantity AS purchased_quantity,
         oi.unit_price AS price_at_purchase,
         (oi.unit_price * COALESCE(ri.requested_quantity, 1)) AS requested_line_total,
         p.name AS product_name
       FROM return_items ri
       JOIN order_items oi ON ri.order_item_id = oi.order_item_id
       LEFT JOIN products p ON oi.product_id = p.product_id
       WHERE ri.return_id = $1`,
      [returnId]
    )

    res.json({
      ...returnRow,
      items: itemsResult.rows
    })
  } catch (error) {
    res.status(500).json({ message: 'Error fetching return', error: error.message })
  }
}

// Buyer/Admin: returns for an order
export const getOrderReturns = async (req, res) => {
  try {
    const { orderId } = req.params
    const userId = req.user.id
    const isAdmin = Boolean(req.user.is_admin)

    const ownershipCheck = await pool.query(
      'SELECT user_id FROM orders WHERE order_id = $1',
      [orderId]
    )

    if (ownershipCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' })
    }

    if (!isAdmin && Number(ownershipCheck.rows[0].user_id) !== Number(userId)) {
      return res.status(403).json({ message: 'Unauthorized to view returns for this order' })
    }

    const result = await pool.query(
      `SELECT
         r.*,
         COALESCE(
           (
             SELECT json_agg(ri.order_item_id ORDER BY ri.order_item_id)
             FROM return_items ri
             WHERE ri.return_id = r.return_id
           ),
           '[]'::json
         ) AS order_item_ids,
         COALESCE(
           (
             SELECT json_agg(
               json_build_object(
                 'order_item_id', ri.order_item_id,
                 'requested_quantity', COALESCE(ri.requested_quantity, 1)
               )
               ORDER BY ri.order_item_id
             )
             FROM return_items ri
             WHERE ri.return_id = r.return_id
           ),
           '[]'::json
         ) AS returned_items
       FROM returns r
       WHERE r.order_id = $1
       ORDER BY r.requested_at DESC`,
      [orderId]
    )

    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching returns', error: error.message })
  }
}

// Admin: list return requests for action center
export const getRequestedReturnsForAdmin = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         r.return_id,
         r.order_id,
         r.return_status,
         r.requested_at,
         r.customer_message,
         r.admin_message,
         r.admin_action,
         r.replacement_product_id,
        r.delivery_person_id AS return_delivery_person_id,
        r.delivery_assigned_at,
        du.first_name || ' ' || du.last_name AS return_delivery_person_name,
         o.order_tracking_id,
         o.order_status,
         o.delivery_person_id,
         u.first_name || ' ' || u.last_name AS buyer_name,
         u.email AS buyer_email,
         COALESCE(ri.items, '[]'::json) AS items
       FROM returns r
       JOIN orders o ON r.order_id = o.order_id
       LEFT JOIN users u ON o.user_id = u.user_id
       LEFT JOIN users du ON r.delivery_person_id = du.user_id
       LEFT JOIN LATERAL (
         SELECT json_agg(
           json_build_object(
             'order_item_id', oi.order_item_id,
             'product_id', oi.product_id,
             'product_name', COALESCE(oi.product_name, p.name, 'Product'),
             'requested_quantity', COALESCE(ri.requested_quantity, oi.quantity),
             'max_quantity', COALESCE(ri.requested_quantity, oi.quantity),
             'purchased_quantity', oi.quantity,
             'unit_price', oi.unit_price,
             'line_total', (oi.unit_price * COALESCE(ri.requested_quantity, oi.quantity)),
             'purchased_line_total', oi.total_price,
             'current_stock', COALESCE(p.stock_quantity, 0),
             'reason', ri.reason,
             'condition', ri.condition
           )
           ORDER BY ri.return_item_id
         ) AS items
         FROM return_items ri
         JOIN order_items oi ON ri.order_item_id = oi.order_item_id
         LEFT JOIN products p ON oi.product_id = p.product_id
         WHERE ri.return_id = r.return_id
       ) ri ON TRUE
       ORDER BY
         CASE WHEN r.return_status IN ('requested', 'in_review', 'assigned', 'pickup_in_progress', 'delivered_to_admin', 'replacement_pending_assignment', 'replacement_assigned', 'replacement_pickup_in_progress') THEN 0 ELSE 1 END,
         r.requested_at DESC`,
      []
    )

    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching requested returns', error: error.message })
  }
}

// Admin: return requests waiting for delivery assignment
export const getReturnsPendingAssignment = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         r.return_id,
         r.order_id,
         r.return_status,
         r.requested_at,
         r.customer_message,
         o.order_tracking_id,
         u.first_name || ' ' || u.last_name AS buyer_name,
         u.email AS buyer_email
       FROM returns r
       JOIN orders o ON o.order_id = r.order_id
       LEFT JOIN users u ON u.user_id = o.user_id
       WHERE r.delivery_person_id IS NULL
         AND r.return_status IN ('requested', 'in_review', 'replacement_pending_assignment')
       ORDER BY r.requested_at ASC`,
      []
    )

    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching pending return assignments', error: error.message })
  }
}

// Admin: assign return pickup to a delivery person
export const assignReturnToDeliveryMan = async (req, res) => {
  const client = await pool.connect()

  try {
    const { returnId } = req.params
    const { delivery_person_id } = req.body
    const parsedReturnId = parseInt(returnId, 10)
    const deliveryPersonId = parseInt(delivery_person_id, 10)

    if (!Number.isFinite(parsedReturnId) || !Number.isFinite(deliveryPersonId)) {
      return res.status(400).json({ message: 'Valid returnId and delivery_person_id are required' })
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
      `UPDATE returns
       SET delivery_person_id = $1,
           delivery_assigned_at = CURRENT_TIMESTAMP,
           return_status = CASE
             WHEN return_status IN ('requested', 'in_review') THEN 'assigned'
             WHEN return_status = 'replacement_pending_assignment' THEN 'replacement_assigned'
             ELSE return_status
           END
       WHERE return_id = $2
         AND return_status IN ('requested', 'in_review', 'assigned', 'pickup_in_progress', 'delivered_to_admin', 'replacement_pending_assignment', 'replacement_assigned', 'replacement_pickup_in_progress')
       RETURNING *`,
      [deliveryPersonId, parsedReturnId]
    )

    if (assignResult.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(409).json({ message: 'Return is not eligible for assignment' })
    }

    await client.query('COMMIT')

    const assignedReturn = assignResult.rows[0]

    try {
      await createNotification({
        userId: deliveryPersonId,
        type: 'return_assignment',
        title: `New return assignment #${assignedReturn.return_id}`,
        message: `Return for order #${assignedReturn.order_id} has been assigned to you.`
      })
    } catch (notifyErr) {
      console.error('Return assignment notification failed:', notifyErr.message)
    }

    res.json({
      message: 'Return assigned successfully',
      return_request: assignedReturn,
      delivery_person: deliveryUser.rows[0]
    })
  } catch (error) {
    await client.query('ROLLBACK')
    res.status(500).json({ message: 'Error assigning return', error: error.message })
  } finally {
    client.release()
  }
}

// Delivery person: only their own pending return assignments
export const getMyAssignedReturns = async (req, res) => {
  try {
    const deliveryPersonId = req.user.id

    const result = await pool.query(
      `SELECT
         r.return_id,
         r.order_id,
         r.return_status,
         r.requested_at,
         r.delivery_assigned_at,
         r.customer_message,
         r.return_reason,
         o.order_tracking_id,
         u.first_name || ' ' || u.last_name AS buyer_name,
         u.email AS buyer_email
       FROM returns r
       JOIN orders o ON o.order_id = r.order_id
       LEFT JOIN users u ON u.user_id = o.user_id
       WHERE r.delivery_person_id = $1
         AND r.return_status IN ('assigned', 'pickup_in_progress', 'requested', 'in_review', 'replacement_assigned', 'replacement_pickup_in_progress')
       ORDER BY COALESCE(r.delivery_assigned_at, r.requested_at) DESC`,
      [deliveryPersonId]
    )

    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching assigned returns', error: error.message })
  }
}

// Delivery person: mark assigned return as picked from buyer
export const pickAssignedReturn = async (req, res) => {
  try {
    const { returnId } = req.params
    const deliveryPersonId = req.user.id

    const result = await pool.query(
      `UPDATE returns
       SET return_status = CASE
         WHEN return_status = 'replacement_assigned' THEN 'replacement_pickup_in_progress'
         ELSE 'pickup_in_progress'
       END
       WHERE return_id = $1
         AND delivery_person_id = $2
         AND return_status IN ('assigned', 'requested', 'in_review', 'replacement_assigned')
       RETURNING *`,
      [returnId, deliveryPersonId]
    )

    if (result.rows.length === 0) {
      return res.status(409).json({ message: 'Return is not assigned to you or is not ready for pickup.' })
    }

    const pickedReturn = result.rows[0]
    try {
      await notifyAdmins({
        type: 'return_pickup_started',
        title: `Return #${pickedReturn.return_id} picked by delivery`,
        message: `Pickup is in progress for order #${pickedReturn.order_id}.`
      })
    } catch (notifyErr) {
      console.error('Return pickup notification failed:', notifyErr.message)
    }

    res.json({ message: 'Return pickup started', return_request: pickedReturn })
  } catch (error) {
    res.status(500).json({ message: 'Error picking assigned return', error: error.message })
  }
}

// Delivery person: mark picked return as delivered back to admin
export const completeAssignedReturn = async (req, res) => {
  try {
    const { returnId } = req.params
    const deliveryPersonId = req.user.id

    const result = await pool.query(
      `UPDATE returns
       SET return_status = 'delivered_to_admin'
       WHERE return_id = $1
         AND delivery_person_id = $2
         AND return_status = 'pickup_in_progress'
       RETURNING *`,
      [returnId, deliveryPersonId]
    )

    if (result.rows.length === 0) {
      return res.status(409).json({ message: 'Return is not ready to mark delivered.' })
    }

    const deliveredReturn = result.rows[0]
    try {
      await notifyAdmins({
        type: 'return_delivered_to_admin',
        title: `Return #${deliveredReturn.return_id} delivered to admin`,
        message: `Returned product from order #${deliveredReturn.order_id} is now with admin for review.`
      })
    } catch (notifyErr) {
      console.error('Return completion notification failed:', notifyErr.message)
    }

    res.json({ message: 'Return delivered to admin successfully', return_request: deliveredReturn })
  } catch (error) {
    res.status(500).json({ message: 'Error completing assigned return', error: error.message })
  }
}

// Delivery person: mark replacement delivery completed to customer
export const markReplacementDeliveredToCustomer = async (req, res) => {
  try {
    const { returnId } = req.params
    const deliveryPersonId = req.user.id

    const result = await pool.query(
      `UPDATE returns
       SET return_status = 'replacement_delivered',
           resolved_at = NULL
       WHERE return_id = $1
         AND delivery_person_id = $2
         AND return_status = 'replacement_pickup_in_progress'
       RETURNING *`,
      [returnId, deliveryPersonId]
    )

    if (result.rows.length === 0) {
      return res.status(409).json({ message: 'Replacement must be picked first before marking delivered.' })
    }

    const deliveredReplacement = result.rows[0]
    try {
      if (deliveredReplacement.requested_by) {
        await createNotification({
          userId: deliveredReplacement.requested_by,
          type: 'replacement_delivered',
          title: `Replacement delivered for Order #${deliveredReplacement.order_id}`,
          message: 'Your replacement product was marked delivered. Please confirm in your order details once it is received and working.'
        })
      }

      await notifyAdmins({
        type: 'replacement_delivered',
        title: `Replacement delivered for Return #${deliveredReplacement.return_id}`,
        message: `Delivery man marked replacement delivered for order #${deliveredReplacement.order_id}. Waiting for customer confirmation.`
      })
    } catch (notifyErr) {
      console.error('Replacement delivered notification failed:', notifyErr.message)
    }

    res.json({ message: 'Replacement marked delivered; waiting for customer confirmation', return_request: deliveredReplacement })
  } catch (error) {
    res.status(500).json({ message: 'Error marking replacement delivered', error: error.message })
  }
}

// Buyer: confirm delivered replacement is received and working
export const confirmReplacementByBuyer = async (req, res) => {
  try {
    const { returnId } = req.params
    const buyerId = req.user.id

    const result = await pool.query(
      `UPDATE returns r
       SET return_status = 'replaced',
           resolved_at = CURRENT_TIMESTAMP
       FROM orders o
       WHERE r.return_id = $1
         AND r.order_id = o.order_id
         AND o.user_id = $2
         AND r.return_status = 'replacement_delivered'
       RETURNING r.*`,
      [returnId, buyerId]
    )

    if (result.rows.length === 0) {
      return res.status(409).json({ message: 'Replacement is not ready for customer confirmation.' })
    }

    const confirmedReturn = result.rows[0]

    try {
      await notifyAdmins({
        type: 'replacement_confirmed',
        title: `Customer confirmed replacement for Return #${confirmedReturn.return_id}`,
        message: `Buyer confirmed replacement is received and working for order #${confirmedReturn.order_id}.`
      })

      if (confirmedReturn.delivery_person_id) {
        await createNotification({
          userId: confirmedReturn.delivery_person_id,
          type: 'replacement_confirmed',
          title: `Replacement confirmed for Order #${confirmedReturn.order_id}`,
          message: 'Customer confirmed replacement delivery successfully.'
        })
      }
    } catch (notifyErr) {
      console.error('Replacement confirmation notification failed:', notifyErr.message)
    }

    res.json({ message: 'Replacement confirmed successfully', return_request: confirmedReturn })
  } catch (error) {
    res.status(500).json({ message: 'Error confirming replacement', error: error.message })
  }
}

// Admin: decide return outcome
export const resolveReturnByAdmin = async (req, res) => {
  const client = await pool.connect()

  try {
    const adminUserId = req.user.id
    const { returnId } = req.params
    const { action, admin_message, replacement_product_id } = req.body

    if (!ADMIN_RETURN_ACTIONS.includes(action)) {
      return res.status(400).json({ message: 'Invalid action. Use cancel_delivery or replace_product' })
    }

    await client.query('BEGIN')

    const returnResult = await client.query(
      `SELECT r.*, o.user_id AS buyer_user_id, o.order_status, o.total_amount
       FROM returns r
       JOIN orders o ON r.order_id = o.order_id
       WHERE r.return_id = $1
       FOR UPDATE`,
      [returnId]
    )

    if (returnResult.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Return not found' })
    }

    const requestRow = returnResult.rows[0]
    if (!['delivered_to_admin'].includes(String(requestRow.return_status || '').toLowerCase())) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: 'Admin can resolve this return only after delivery man delivers the returned product to admin.' })
    }

    const returnItemsResult = await client.query(
      `SELECT
         ri.return_item_id,
         ri.order_item_id,
         oi.product_id,
         COALESCE(ri.requested_quantity, oi.quantity) AS requested_quantity,
         oi.quantity AS purchased_quantity,
        oi.unit_price,
         oi.total_price
       FROM return_items ri
       JOIN order_items oi ON ri.order_item_id = oi.order_item_id
       WHERE ri.return_id = $1
       ORDER BY ri.return_item_id ASC`,
      [returnId]
    )

    const selectedReturnItems = returnItemsResult.rows.map((row) => ({
      ...row,
      quantity: Number(row.requested_quantity || 1)
    }))

    const itemsToResolve = selectedReturnItems

    let returnAmount = itemsToResolve.reduce((sum, row) => sum + calculateLineAmount(row), 0)
    if (returnAmount <= 0) {
      returnAmount = Number(requestRow.total_amount || 0)
    }

    const adminMessage = (admin_message || '').trim() || (action === 'cancel_delivery'
      ? 'Sorry for the inconvenience. Your return is approved and refund has been initiated.'
      : 'We approved your replacement request. A replacement item will be prepared shortly.')

    if (action === 'cancel_delivery') {
      await client.query(
        `UPDATE payments
         SET payment_status = CASE
           WHEN $2 >= $3 THEN 'refunded'
           ELSE 'partially_refunded'
         END
         WHERE order_id = $1`,
        [requestRow.order_id, returnAmount, Number(requestRow.total_amount || 0)]
      )

      await client.query(
        `UPDATE returns
         SET return_status = 'cancelled',
             admin_action = 'cancel_delivery',
             admin_message = $1,
             resolved_by = $2,
             resolved_at = CURRENT_TIMESTAMP
         WHERE return_id = $3`,
        [adminMessage, adminUserId, returnId]
      )

      await client.query('COMMIT')

      await createNotification({
        userId: requestRow.buyer_user_id,
        type: 'return_resolved',
        title: `Refund approved for Order #${requestRow.order_id}`,
        message: `${adminMessage} Refund amount: $${Number(returnAmount || 0).toFixed(2)}.`
      })

      if (requestRow.delivery_person_id) {
        await createNotification({
          userId: requestRow.delivery_person_id,
          type: 'delivery_cancelled',
          title: `Delivery cancelled for Order #${requestRow.order_id}`,
          message: 'Admin cancelled this order after a buyer return request.'
        })
      }

      await notifyAdmins({
        type: 'return_resolved',
        title: `Return cancelled delivery for Order #${requestRow.order_id}`,
        message: adminMessage
      })

      return res.json({ message: 'Return request resolved by cancelling delivery' })
    }

    let itemsToReplace = itemsToResolve

    if (itemsToReplace.length === 0) {
      const fallbackOrderItems = await client.query(
        `SELECT order_item_id, product_id, quantity, total_price
         FROM order_items
         WHERE order_id = $1
         ORDER BY order_item_id ASC
         LIMIT 1`,
        [requestRow.order_id]
      )
      itemsToReplace = fallbackOrderItems.rows
    }

    if (itemsToReplace.length === 0) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: 'No order item found to replace' })
    }

    const requiredByProduct = new Map()
    for (const item of itemsToReplace) {
      const targetProductId = Number(replacement_product_id || item.product_id)
      const targetQty = Number(item.quantity || 1)
      const previous = requiredByProduct.get(targetProductId) || 0
      requiredByProduct.set(targetProductId, previous + targetQty)
    }

    const productIds = Array.from(requiredByProduct.keys())
    const productRowsResult = await client.query(
      `SELECT product_id, name, stock_quantity
       FROM products
       WHERE product_id = ANY($1::int[])
       FOR UPDATE`,
      [productIds]
    )
    const productRows = productRowsResult.rows
    const productMap = new Map(productRows.map((row) => [Number(row.product_id), row]))

    for (const [productId, qty] of requiredByProduct.entries()) {
      const stockRow = productMap.get(Number(productId))
      if (!stockRow || Number(stockRow.stock_quantity || 0) < Number(qty || 0)) {
        const fallbackMessage = 'Sorry, replacement stock is not available right now. Refund has been initiated.'

        await client.query(
          `UPDATE payments
           SET payment_status = CASE
             WHEN $2 >= $3 THEN 'refunded'
             ELSE 'partially_refunded'
           END
           WHERE order_id = $1`,
          [requestRow.order_id, returnAmount, Number(requestRow.total_amount || 0)]
        )

        await client.query(
          `UPDATE returns
           SET return_status = 'cancelled',
               admin_action = 'cancel_delivery',
               admin_message = $1,
               resolved_by = $2,
               resolved_at = CURRENT_TIMESTAMP
           WHERE return_id = $3`,
          [fallbackMessage, adminUserId, returnId]
        )

        await client.query('COMMIT')

        await createNotification({
          userId: requestRow.buyer_user_id,
          type: 'return_resolved',
          title: `Refund approved for Order #${requestRow.order_id}`,
          message: `${fallbackMessage} Refund amount: $${Number(returnAmount || 0).toFixed(2)}.`
        })

        return res.json({ message: 'Replacement stock unavailable. Return cancelled and refund initiated.' })
      }
    }

    for (const [productId, qty] of requiredByProduct.entries()) {
      await client.query(
        `UPDATE products
         SET stock_quantity = stock_quantity - $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE product_id = $2`,
        [qty, productId]
      )
    }

    await client.query(
      `UPDATE returns
       SET return_status = 'replacement_pending_assignment',
           admin_action = 'replace_product',
           admin_message = $1,
           replacement_product_id = $2,
           delivery_person_id = NULL,
           delivery_assigned_at = NULL,
           resolved_by = $3,
           resolved_at = NULL
       WHERE return_id = $4`,
      [adminMessage, replacement_product_id, adminUserId, returnId]
    )

    await client.query('COMMIT')

    await createNotification({
      userId: requestRow.buyer_user_id,
      type: 'return_resolved',
      title: `Replacement approved for Order #${requestRow.order_id}`,
      message: `${adminMessage} No delivery charge will be applied for this replacement delivery.`
    })

    await notifyAdmins({
      type: 'return_resolved',
      title: `Replacement approved for Order #${requestRow.order_id}`,
      message: 'Replacement stock has been reserved for returned item(s). Please assign a delivery man for replacement delivery.'
    })

    res.json({ message: 'Return request resolved with replacement' })
  } catch (error) {
    await client.query('ROLLBACK')
    res.status(500).json({ message: 'Error resolving return request', error: error.message })
  } finally {
    client.release()
  }
}

// Admin only fallback updater
export const updateReturnStatus = async (req, res) => {
  try {
    const { returnId } = req.params
    const { return_status } = req.body

    const result = await pool.query(
      `UPDATE returns
       SET return_status = $1,
           resolved_at = CASE WHEN $1 IN ('cancelled', 'replaced', 'rejected') THEN CURRENT_TIMESTAMP ELSE resolved_at END
       WHERE return_id = $2
       RETURNING *`,
      [return_status, returnId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Return not found' })
    }

    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error updating return', error: error.message })
  }
}
