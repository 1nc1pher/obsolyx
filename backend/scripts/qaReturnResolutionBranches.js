import axios from 'axios'
import pool from '../config/database.js'

const base = 'http://localhost:5000/api'
const ts = Date.now()
const adminEmail = `qa.return.admin.${ts}@example.com`
const password = 'TestPass123'

const out = {
  ok: false,
  replacementBranch: { ok: false },
  fallbackBranch: { ok: false }
}

let snapshot = null
let createdReturnId = null

try {
  const adminReg = await axios.post(`${base}/users/register`, {
    first_name: 'QA',
    last_name: 'ReturnAdmin',
    email: adminEmail,
    password,
    role: 'admin'
  })

  const adminToken = adminReg.data.token
  const adminHeaders = { headers: { Authorization: `Bearer ${adminToken}` } }

  let returnQuery = await pool.query(
    `SELECT
       r.return_id,
       r.order_id,
       r.return_status,
       r.admin_action,
       r.admin_message,
       r.replacement_product_id,
       o.total_amount,
       p.payment_status,
       oi.product_id,
       oi.quantity,
       pr.stock_quantity
     FROM returns r
     JOIN orders o ON o.order_id = r.order_id
     LEFT JOIN payments p ON p.order_id = o.order_id
     JOIN return_items ri ON ri.return_id = r.return_id
     JOIN order_items oi ON oi.order_item_id = ri.order_item_id
     JOIN products pr ON pr.product_id = oi.product_id
     ORDER BY r.return_id ASC, ri.return_item_id ASC
     LIMIT 1`
  )

  if (returnQuery.rows.length === 0) {
    const seedCandidate = await pool.query(
      `SELECT o.order_id, o.user_id, oi.order_item_id, oi.product_id, oi.quantity, pr.stock_quantity
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.order_id
       JOIN products pr ON pr.product_id = oi.product_id
       ORDER BY o.order_id ASC, oi.order_item_id ASC
       LIMIT 1`
    )

    if (seedCandidate.rows.length === 0) {
      throw new Error('No order items found to seed a temporary return for QA')
    }

    const candidate = seedCandidate.rows[0]
    const seededReturn = await pool.query(
      `INSERT INTO returns (
         order_id,
         requested_by,
         return_reason,
         customer_message,
         return_status,
         admin_action
       ) VALUES ($1, $2, $3, $4, 'requested', 'pending')
       RETURNING return_id`,
      [candidate.order_id, candidate.user_id, 'QA temporary return', 'QA seeded return for branch validation']
    )

    createdReturnId = seededReturn.rows[0].return_id

    await pool.query(
      `INSERT INTO return_items (return_id, order_item_id, reason, condition)
       VALUES ($1, $2, $3, $4)`,
      [createdReturnId, candidate.order_item_id, 'QA seeded item', 'used']
    )

    returnQuery = await pool.query(
      `SELECT
         r.return_id,
         r.order_id,
         r.return_status,
         r.admin_action,
         r.admin_message,
         r.replacement_product_id,
         o.total_amount,
         p.payment_status,
         oi.product_id,
         oi.quantity,
         pr.stock_quantity
       FROM returns r
       JOIN orders o ON o.order_id = r.order_id
       LEFT JOIN payments p ON p.order_id = o.order_id
       JOIN return_items ri ON ri.return_id = r.return_id
       JOIN order_items oi ON oi.order_item_id = ri.order_item_id
       JOIN products pr ON pr.product_id = oi.product_id
       WHERE r.return_id = $1
       LIMIT 1`,
      [createdReturnId]
    )

    out.seededReturn = true
  }

  const row = returnQuery.rows[0]
  snapshot = {
    returnId: row.return_id,
    orderId: row.order_id,
    originalReturnStatus: row.return_status,
    originalAdminAction: row.admin_action,
    originalAdminMessage: row.admin_message,
    originalReplacementProductId: row.replacement_product_id,
    originalPaymentStatus: row.payment_status,
    productId: row.product_id,
    requiredQty: Number(row.quantity || 1),
    originalStock: Number(row.stock_quantity || 0)
  }

  out.returnId = snapshot.returnId
  out.orderId = snapshot.orderId
  out.productId = snapshot.productId

  // Branch 1: replacement succeeds when stock is sufficient.
  await pool.query(
    `UPDATE returns
     SET return_status = 'delivered_to_admin',
         admin_action = NULL,
         admin_message = NULL,
         replacement_product_id = NULL,
         resolved_at = NULL,
         resolved_by = NULL
     WHERE return_id = $1`,
    [snapshot.returnId]
  )
  await pool.query('UPDATE products SET stock_quantity = $1 WHERE product_id = $2', [snapshot.requiredQty + 5, snapshot.productId])

  const replaceResp = await axios.put(
    `${base}/returns/${snapshot.returnId}/admin-action`,
    {
      action: 'replace_product',
      admin_message: 'QA: replacement branch validation'
    },
    adminHeaders
  )

  const postReplace = await pool.query(
    `SELECT r.return_status, r.admin_action, p.payment_status, pr.stock_quantity
     FROM returns r
     LEFT JOIN payments p ON p.order_id = r.order_id
     JOIN products pr ON pr.product_id = $2
     WHERE r.return_id = $1`,
    [snapshot.returnId, snapshot.productId]
  )

  const replaceState = postReplace.rows[0]
  out.replacementBranch = {
    ok:
      replaceResp.data?.message === 'Return request resolved with replacement' &&
      replaceState.return_status === 'replacement_pending_assignment' &&
      replaceState.admin_action === 'replace_product' &&
      Number(replaceState.stock_quantity) === 5,
    responseMessage: replaceResp.data?.message,
    returnStatus: replaceState.return_status,
    adminAction: replaceState.admin_action,
    stockAfter: Number(replaceState.stock_quantity)
  }

  // Branch 2: replacement falls back to refund when stock is insufficient.
  await pool.query(
    `UPDATE returns
     SET return_status = 'delivered_to_admin',
         admin_action = NULL,
         admin_message = NULL,
         replacement_product_id = NULL,
         resolved_at = NULL,
         resolved_by = NULL
     WHERE return_id = $1`,
    [snapshot.returnId]
  )
  if (snapshot.originalPaymentStatus) {
    await pool.query('UPDATE payments SET payment_status = $1 WHERE order_id = $2', [snapshot.originalPaymentStatus, snapshot.orderId])
  }
  await pool.query('UPDATE products SET stock_quantity = 0 WHERE product_id = $1', [snapshot.productId])

  const fallbackResp = await axios.put(
    `${base}/returns/${snapshot.returnId}/admin-action`,
    {
      action: 'replace_product',
      admin_message: 'QA: fallback branch validation'
    },
    adminHeaders
  )

  const postFallback = await pool.query(
    `SELECT r.return_status, r.admin_action, p.payment_status, pr.stock_quantity
     FROM returns r
     LEFT JOIN payments p ON p.order_id = r.order_id
     JOIN products pr ON pr.product_id = $2
     WHERE r.return_id = $1`,
    [snapshot.returnId, snapshot.productId]
  )

  const fallbackState = postFallback.rows[0]
  out.fallbackBranch = {
    ok:
      fallbackResp.data?.message === 'Replacement stock unavailable. Return cancelled and refund initiated.' &&
      fallbackState.return_status === 'cancelled' &&
      fallbackState.admin_action === 'cancel_delivery' &&
      ['refunded', 'partially_refunded', null].includes(fallbackState.payment_status),
    responseMessage: fallbackResp.data?.message,
    returnStatus: fallbackState.return_status,
    adminAction: fallbackState.admin_action,
    paymentStatus: fallbackState.payment_status,
    stockAfter: Number(fallbackState.stock_quantity)
  }

  out.ok = out.replacementBranch.ok && out.fallbackBranch.ok
} catch (error) {
  out.error = error.response?.data || error.message
} finally {
  try {
    if (snapshot) {
      await pool.query(
        `UPDATE returns
         SET return_status = $1,
             admin_action = $2,
             admin_message = $3,
             replacement_product_id = $4
         WHERE return_id = $5`,
        [
          snapshot.originalReturnStatus,
          snapshot.originalAdminAction,
          snapshot.originalAdminMessage,
          snapshot.originalReplacementProductId,
          snapshot.returnId
        ]
      )

      if (snapshot.originalPaymentStatus) {
        await pool.query(
          'UPDATE payments SET payment_status = $1 WHERE order_id = $2',
          [snapshot.originalPaymentStatus, snapshot.orderId]
        )
      }

      await pool.query(
        'UPDATE products SET stock_quantity = $1 WHERE product_id = $2',
        [snapshot.originalStock, snapshot.productId]
      )

      if (createdReturnId) {
        await pool.query('DELETE FROM returns WHERE return_id = $1', [createdReturnId])
      }
    }
  } catch {
    // Best-effort cleanup.
  }

  console.log(JSON.stringify(out, null, 2))
  await pool.end()
}