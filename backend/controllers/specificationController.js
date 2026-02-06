import pool from '../config/database.js'

// Get all specifications
export const getAllSpecifications = async (req, res) => {
  try {
    // Since we don't have a specifications table, return empty array
    res.json([])
  } catch (error) {
    res.status(500).json({ message: 'Error fetching specifications', error: error.message })
  }
}

// Get specifications for a product
export const getProductSpecifications = async (req, res) => {
  try {
    const { productId } = req.params
    
    // Get specifications from JSONB column in products table
    const result = await pool.query(`
      SELECT specifications
      FROM products
      WHERE product_id = $1
    `, [productId])
    
    const specs = result.rows[0]?.specifications || {}
    
    // Convert JSONB to array format
    const specsArray = Object.entries(specs).map(([key, value]) => ({
      spec_name: key,
      spec_value: value
    }))
    
    res.json(specsArray)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching specifications', error: error.message })
  }
}

// Add specification to product
export const addProductSpecification = async (req, res) => {
  try {
    const { productId } = req.params
    const { spec_id, value } = req.body
    
    const result = await pool.query(`
      INSERT INTO product_specifications (product_id, spec_id, value)
      VALUES ($1, $2, $3)
      ON CONFLICT (product_id, spec_id) DO UPDATE SET value = $3
      RETURNING *
    `, [productId, spec_id, value])
    
    res.status(201).json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error adding specification', error: error.message })
  }
}

// Create new specification type
export const createSpecification = async (req, res) => {
  try {
    const { spec_name, unit } = req.body
    
    const result = await pool.query(
      'INSERT INTO specifications (spec_name, unit) VALUES ($1, $2) RETURNING *',
      [spec_name, unit]
    )
    
    res.status(201).json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error creating specification', error: error.message })
  }
}
