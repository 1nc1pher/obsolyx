import pool from '../config/database.js'
import Stripe from 'stripe'

// Lazy Stripe init — env vars are not available at import time (ESM + dotenv)
let _stripe = null
function getStripe() {
  if (_stripe === null && process.env.STRIPE_SECRET_KEY) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2024-04-10' })
  }
  return _stripe
}

// ── Create a Stripe PaymentIntent ────────────────────────────────────────────
export const createPaymentIntent = async (req, res) => {
  const stripe = getStripe()
  if (!stripe) {
    return res.status(503).json({
      message: 'Payment processing is not configured. Set STRIPE_SECRET_KEY in .env.'
    })
  }
  try {
    const { amount, currency = 'usd', order_id } = req.body
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'A positive amount (in cents) is required' })
    }
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount),
      currency,
      metadata: {
        order_id: order_id?.toString() || '',
        user_id: req.user?.id?.toString() || ''
      }
    })
    res.json({ clientSecret: paymentIntent.client_secret, paymentIntentId: paymentIntent.id })
  } catch (error) {
    console.error('Stripe createPaymentIntent error:', error)
    res.status(500).json({ message: 'Failed to create payment intent', error: error.message })
  }
}

// ── Stripe Webhook ───────────────────────────────────────────────────────────
// Must be registered with express.raw() BEFORE express.json() in server.js
export const handleWebhook = async (req, res) => {
  const stripe = getStripe()
  if (!stripe) return res.status(503).json({ message: 'Stripe not configured' })

  const sig = req.headers['stripe-signature']
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  let event
  try {
    event = webhookSecret
      ? stripe.webhooks.constructEvent(req.body, sig, webhookSecret)
      : JSON.parse(req.body)
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message)
    return res.status(400).json({ message: `Webhook error: ${err.message}` })
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const pi = event.data.object
        const orderId = pi.metadata?.order_id
        if (orderId) {
          await pool.query(
            `UPDATE payments SET payment_status = 'completed', paid_at = CURRENT_TIMESTAMP,
             transaction_reference = $1 WHERE order_id = $2`,
            [pi.id, orderId]
          )
          await pool.query(
            `UPDATE orders SET order_status = 'confirmed' WHERE order_id = $1`, [orderId]
          )
        }
        break
      }
      case 'payment_intent.payment_failed': {
        const pi = event.data.object
        const orderId = pi.metadata?.order_id
        if (orderId) {
          await pool.query(
            `UPDATE payments SET payment_status = 'failed' WHERE order_id = $1`, [orderId]
          )
        }
        break
      }
      default:
        break
    }
    res.json({ received: true })
  } catch (error) {
    console.error('Webhook processing error:', error)
    res.status(500).json({ message: 'Webhook processing failed' })
  }
}

// ── Create payment record (COD / internal) ───────────────────────────────────
export const createPayment = async (req, res) => {
  try {
    const { order_id, payment_method, transaction_reference } = req.body
    
    const result = await pool.query(
      `INSERT INTO payments (order_id, payment_method, transaction_reference, payment_status) 
       VALUES ($1, $2, $3, 'pending') RETURNING *`,
      [order_id, payment_method, transaction_reference]
    )
    
    res.status(201).json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error creating payment', error: error.message })
  }
}

// Get payment by order
export const getPaymentByOrder = async (req, res) => {
  try {
    const { orderId } = req.params
    
    const result = await pool.query(
      'SELECT * FROM payments WHERE order_id = $1',
      [orderId]
    )
    
    res.json(result.rows[0] || null)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching payment', error: error.message })
  }
}

// Update payment status
export const updatePaymentStatus = async (req, res) => {
  try {
    const { paymentId } = req.params
    const { payment_status, transaction_reference } = req.body
    
    let query = 'UPDATE payments SET payment_status = $1'
    const params = [payment_status]
    
    if (payment_status === 'completed') {
      query += ', paid_at = CURRENT_TIMESTAMP'
    }
    
    if (transaction_reference) {
      params.push(transaction_reference)
      query += `, transaction_reference = $${params.length}`
    }
    
    params.push(paymentId)
    query += ` WHERE payment_id = $${params.length} RETURNING *`
    
    const result = await pool.query(query, params)
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Payment not found' })
    }
    
    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error updating payment', error: error.message })
  }
}
