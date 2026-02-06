import pool from '../config/database.js'

// Create payment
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
