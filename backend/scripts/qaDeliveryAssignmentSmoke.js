import axios from 'axios'
import pool from '../config/database.js'

const base = 'http://localhost:5000/api'
const ts = Date.now()
const adminEmail = `qa.admin.${ts}@example.com`
const deliveryEmail = `qa.delivery.${ts}@example.com`
const password = 'TestPass123'

const out = { ok: false }
let originalOrder = null
let originalReturn = null

try {
  const adminReg = await axios.post(`${base}/users/register`, {
    first_name: 'QA',
    last_name: 'Admin',
    email: adminEmail,
    password,
    role: 'admin'
  })

  const deliveryReg = await axios.post(`${base}/users/register`, {
    first_name: 'QA',
    last_name: 'Delivery',
    email: deliveryEmail,
    password,
    role: 'delivery_man'
  })

  const adminToken = adminReg.data.token
  const deliveryToken = deliveryReg.data.token
  const deliveryId = deliveryReg.data.user.id

  const adminHeaders = { headers: { Authorization: `Bearer ${adminToken}` } }
  const deliveryHeaders = { headers: { Authorization: `Bearer ${deliveryToken}` } }

  const orderRes = await pool.query(
    'SELECT order_id, order_status, delivery_person_id FROM orders ORDER BY order_id LIMIT 1'
  )

  if (orderRes.rows.length === 0) {
    throw new Error('No orders found to run smoke test')
  }

  originalOrder = orderRes.rows[0]

  await pool.query(
    "UPDATE orders SET order_status = 'processing', delivery_person_id = NULL WHERE order_id = $1",
    [originalOrder.order_id]
  )

  const returnRes = await pool.query(
    'SELECT return_id, return_status, delivery_person_id, delivery_assigned_at FROM returns ORDER BY return_id LIMIT 1'
  )

  if (returnRes.rows.length > 0) {
    originalReturn = returnRes.rows[0]

    await pool.query(
      "UPDATE returns SET return_status = 'requested', delivery_person_id = NULL, delivery_assigned_at = NULL WHERE return_id = $1",
      [originalReturn.return_id]
    )
  }

  const pendingOrders = (await axios.get(`${base}/orders/admin/pending-assignment-orders`, adminHeaders)).data
  const pendingReturns = (await axios.get(`${base}/returns/admin/pending-assignment-returns`, adminHeaders)).data

  const targetOrder = pendingOrders.find((o) => o.order_id === originalOrder.order_id)
  if (!targetOrder) {
    throw new Error('Prepared order was not returned by pending assignment endpoint')
  }

  await axios.put(
    `${base}/orders/admin/${originalOrder.order_id}/assign-delivery`,
    { delivery_person_id: deliveryId },
    adminHeaders
  )

  let returnWasTested = false
  if (originalReturn) {
    const targetReturn = pendingReturns.find((r) => r.return_id === originalReturn.return_id)
    if (!targetReturn) {
      throw new Error('Prepared return was not returned by pending return assignment endpoint')
    }

    await axios.put(
      `${base}/returns/admin/${originalReturn.return_id}/assign-delivery`,
      { delivery_person_id: deliveryId },
      adminHeaders
    )

    returnWasTested = true
    out.returnWasTested = returnWasTested
  }

  const deliveryOrders = (await axios.get(`${base}/orders/delivery/available`, deliveryHeaders)).data
  const deliveryReturns = (await axios.get(`${base}/returns/delivery/my-assignments`, deliveryHeaders)).data

  out.ok = true
  out.adminEmail = adminEmail
  out.deliveryEmail = deliveryEmail
  out.orderId = originalOrder.order_id
  out.returnId = originalReturn ? originalReturn.return_id : null
  out.orderVisibleToDelivery = deliveryOrders.some((o) => o.order_id === originalOrder.order_id)
  out.returnVisibleToDelivery = originalReturn
    ? deliveryReturns.some((r) => r.return_id === originalReturn.return_id)
    : null
} catch (error) {
  out.error = error.message
} finally {
  try {
    if (originalOrder) {
      await pool.query(
        'UPDATE orders SET order_status = $1, delivery_person_id = $2 WHERE order_id = $3',
        [originalOrder.order_status, originalOrder.delivery_person_id, originalOrder.order_id]
      )
    }

    if (originalReturn) {
      await pool.query(
        'UPDATE returns SET return_status = $1, delivery_person_id = $2, delivery_assigned_at = $3 WHERE return_id = $4',
        [
          originalReturn.return_status,
          originalReturn.delivery_person_id,
          originalReturn.delivery_assigned_at,
          originalReturn.return_id
        ]
      )
    }
  } catch {
    // Best-effort cleanup for QA data preparation.
  }

  console.log(JSON.stringify(out, null, 2))
  await pool.end()
}
