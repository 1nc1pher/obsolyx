import pool from '../config/database.js'

// Create shipment
export const createShipment = async (req, res) => {
  try {
    const { order_id, tracking_number, carrier_name, estimated_arrival } = req.body
    
    const result = await pool.query(
      `INSERT INTO shipments (order_id, tracking_number, carrier_name, estimated_arrival) 
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [order_id, tracking_number, carrier_name, estimated_arrival]
    )
    
    res.status(201).json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error creating shipment', error: error.message })
  }
}

// Get shipment by order
export const getShipmentByOrder = async (req, res) => {
  try {
    const { orderId } = req.params
    
    const result = await pool.query(
      'SELECT * FROM shipments WHERE order_id = $1',
      [orderId]
    )
    
    res.json(result.rows[0] || null)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching shipment', error: error.message })
  }
}

// Update shipment status
export const updateShipmentStatus = async (req, res) => {
  try {
    const { shipmentId } = req.params
    const { shipment_status, tracking_number, estimated_arrival } = req.body
    
    const result = await pool.query(
      `UPDATE shipments 
       SET shipment_status = COALESCE($1, shipment_status),
           tracking_number = COALESCE($2, tracking_number),
           estimated_arrival = COALESCE($3, estimated_arrival),
           updated_at = CURRENT_TIMESTAMP
       WHERE shipment_id = $4 RETURNING *`,
      [shipment_status, tracking_number, estimated_arrival, shipmentId]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Shipment not found' })
    }
    
    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error updating shipment', error: error.message })
  }
}

// Track shipment
export const trackShipment = async (req, res) => {
  try {
    const { trackingNumber } = req.params
    
    const result = await pool.query(`
      SELECT s.*, o.order_status, o.order_date
      FROM shipments s
      JOIN orders o ON s.order_id = o.order_id
      WHERE s.tracking_number = $1
    `, [trackingNumber])
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Shipment not found' })
    }
    
    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error tracking shipment', error: error.message })
  }
}
