import pool from '../config/database.js'

// Get all categories with subcategories
export const getAllCategories = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.*, 
             c.name as category_name,
             p.name as parent_name,
             (SELECT COUNT(*) FROM products WHERE category_id = c.category_id) as product_count
      FROM categories c
      LEFT JOIN categories p ON c.parent_category_id = p.category_id
      ORDER BY c.name
    `)
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching categories', error: error.message })
  }
}

// Get category tree (hierarchical)
export const getCategoryTree = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT * FROM categories ORDER BY parent_category_id NULLS FIRST, name
    `)
    
    const categories = result.rows
    const categoryMap = {}
    const tree = []
    
    categories.forEach(cat => {
      categoryMap[cat.category_id] = { ...cat, subcategories: [] }
    })
    
    categories.forEach(cat => {
      if (cat.parent_category_id) {
        categoryMap[cat.parent_category_id]?.subcategories.push(categoryMap[cat.category_id])
      } else {
        tree.push(categoryMap[cat.category_id])
      }
    })
    
    res.json(tree)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching category tree', error: error.message })
  }
}

// Get category by ID
export const getCategoryById = async (req, res) => {
  try {
    const { id } = req.params
    const result = await pool.query(
      'SELECT * FROM categories WHERE category_id = $1',
      [id]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Category not found' })
    }
    
    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error fetching category', error: error.message })
  }
}

// Create category
export const createCategory = async (req, res) => {
  try {
    const { name, description, parent_category_id, image_url } = req.body
    
    if (!name) {
      return res.status(400).json({ message: 'Category name is required' })
    }
    
    const result = await pool.query(
      `INSERT INTO categories (name, description, parent_category_id, image_url) 
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, description || null, parent_category_id || null, image_url || null]
    )
    
    res.status(201).json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error creating category', error: error.message })
  }
}

// Update category
export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params
    const { name, description, parent_category_id, image_url } = req.body
    
    const result = await pool.query(
      `UPDATE categories 
       SET name = $1, description = $2, parent_category_id = $3, image_url = $4
       WHERE category_id = $5 RETURNING *`,
      [name, description, parent_category_id, image_url, id]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Category not found' })
    }
    
    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error updating category', error: error.message })
  }
}

// Delete category
export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params
    const result = await pool.query(
      'DELETE FROM categories WHERE category_id = $1 RETURNING *',
      [id]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Category not found' })
    }
    
    res.json({ message: 'Category deleted successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Error deleting category', error: error.message })
  }
}
