import pool from '../config/database.js'

// Create return request
export const createReturn = async (req, res) => {
  const client = await pool.connect()
  
  try {
    const { order_id, return_reason, items } = req.body
    
    await client.query('BEGIN')
    
    // Create return
    const returnResult = await client.query(
      `INSERT INTO returns (order_id, return_reason) 
       VALUES ($1, $2) RETURNING *`,
      [order_id, return_reason]
    )
    
    const return_id = returnResult.rows[0].return_id
    
    // Create return items
    for (const item of items) {
      await client.query(
        `INSERT INTO return_items (return_id, order_item_id, reason, condition) 
         VALUES ($1, $2, $3, $4)`,
        [return_id, item.order_item_id, item.reason, item.condition]
      )
    }
    
    await client.query('COMMIT')
    
    res.status(201).json(returnResult.rows[0])
  } catch (error) {
    await client.query('ROLLBACK')
    res.status(500).json({ message: 'Error creating return', error: error.message })
  } finally {
    client.release()
  }
}

// Get return by ID
export const getReturnById = async (req, res) => {
  try {
    const { returnId } = req.params
    
    const returnResult = await pool.query(
      'SELECT * FROM returns WHERE return_id = $1',
      [returnId]
    )
    
    if (returnResult.rows.length === 0) {
      return res.status(404).json({ message: 'Return not found' })
    }
    
    const itemsResult = await pool.query(`
      SELECT ri.*, oi.quantity, oi.price_at_purchase, p.name as product_name
      FROM return_items ri
      JOIN order_items oi ON ri.order_item_id = oi.order_item_id
      JOIN products p ON oi.product_id = p.product_id
      WHERE ri.return_id = $1
    `, [returnId])
    
    res.json({
      ...returnResult.rows[0],
      items: itemsResult.rows
    })
  } catch (error) {
    res.status(500).json({ message: 'Error fetching return', error: error.message })
  }
}

// Get returns for order
export const getOrderReturns = async (req, res) => {
  try {
    const { orderId } = req.params
    
    const result = await pool.query(
      'SELECT * FROM returns WHERE order_id = $1 ORDER BY requested_at DESC',
      [orderId]
    )
    
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching returns', error: error.message })
  }
}

// Update return status
export const updateReturnStatus = async (req, res) => {
  try {
    const { returnId } = req.params
    const { return_status } = req.body
    
    const result = await pool.query(
      'UPDATE returns SET return_status = $1 WHERE return_id = $2 RETURNING *',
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
