import pool from '../config/database.js'

// Get inventory for a product
export const getProductInventory = async (req, res) => {
  try {
    const { productId } = req.params
    
    const result = await pool.query(
      'SELECT * FROM inventory WHERE product_id = $1',
      [productId]
    )
    
    res.json(result.rows[0] || { stock_quantity: 0 })
  } catch (error) {
    res.status(500).json({ message: 'Error fetching inventory', error: error.message })
  }
}

// Get all inventory (admin)
export const getAllInventory = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT i.*, p.name as product_name, p.brand
      FROM inventory i
      JOIN products p ON i.product_id = p.product_id
      ORDER BY i.last_updated DESC
    `)
    
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching inventory', error: error.message })
  }
}

// Update inventory
export const updateInventory = async (req, res) => {
  try {
    const { productId } = req.params
    const { stock_quantity, warehouse_location } = req.body
    
    // Upsert inventory
    const result = await pool.query(`
      INSERT INTO inventory (product_id, stock_quantity, warehouse_location)
      VALUES ($1, $2, $3)
      ON CONFLICT (product_id) 
      DO UPDATE SET stock_quantity = $2, warehouse_location = $3, last_updated = CURRENT_TIMESTAMP
      RETURNING *
    `, [productId, stock_quantity, warehouse_location])
    
    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error updating inventory', error: error.message })
  }
}

// Get low stock items
export const getLowStockItems = async (req, res) => {
  try {
    const threshold = req.query.threshold || 10
    
    const result = await pool.query(`
      SELECT i.*, p.name as product_name, p.brand
      FROM inventory i
      JOIN products p ON i.product_id = p.product_id
      WHERE i.stock_quantity <= $1
      ORDER BY i.stock_quantity ASC
    `, [threshold])
    
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching low stock items', error: error.message })
  }
}
