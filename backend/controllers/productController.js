import pool from '../config/database.js'

// Get all products with advanced SQL (CASE, subqueries, JOINs, PL/SQL functions)
export const getAllProducts = async (req, res) => {
  try {
    const { category, brand, minPrice, maxPrice, search, sort, limit = 20, offset = 0 } = req.query
    
    // Advanced SQL: Multiple subqueries, CASE statements, PL/SQL function calls
    let query = `
      SELECT 
        p.*,
        c.name as category_name,
        -- Using PL/SQL function to calculate discounted price
        calculate_discounted_price(p.base_price, p.discount_percentage) as final_price,
        -- Using PL/SQL function to get stock status
        get_stock_status(p.product_id) as stock_status,
        -- CASE statement for availability classification
        CASE 
          WHEN p.stock_quantity = 0 THEN 'unavailable'
          WHEN p.stock_quantity < 10 THEN 'limited'
          WHEN p.stock_quantity < 50 THEN 'available'
          ELSE 'in_stock'
        END as availability,
        -- CASE statement for product popularity
        CASE 
          WHEN COALESCE(r.review_count, 0) > 50 THEN 'Very Popular'
          WHEN COALESCE(r.review_count, 0) > 20 THEN 'Popular'
          WHEN COALESCE(r.review_count, 0) > 5 THEN 'Rated'
          ELSE 'New'
        END as popularity,
        -- CASE statement for discount classification
        CASE 
          WHEN p.discount_percentage >= 30 THEN 'Hot Deal'
          WHEN p.discount_percentage >= 15 THEN 'Great Deal'
          WHEN p.discount_percentage > 0 THEN 'On Sale'
          ELSE 'Regular Price'
        END as deal_type,
        -- Aggregated review data with subquery
        COALESCE(r.avg_rating, 0) as avg_rating,
        COALESCE(r.review_count, 0) as review_count,
        -- Subquery to get primary image
        (
          SELECT image_url 
          FROM product_images 
          WHERE product_id = p.product_id 
          ORDER BY is_primary DESC NULLS LAST, image_id 
          LIMIT 1
        ) as image_url,
        -- Subquery to count total sales
        (
          SELECT COALESCE(SUM(oi.quantity), 0)
          FROM order_items oi
          JOIN orders o ON oi.order_id = o.order_id
          WHERE oi.product_id = p.product_id
            AND o.order_status NOT IN ('cancelled', 'returned')
        ) as total_sold
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN (
        -- Subquery for review aggregation
        SELECT 
          product_id, 
          AVG(rating)::numeric(2,1) as avg_rating, 
          COUNT(*) as review_count
        FROM reviews 
        GROUP BY product_id
      ) r ON p.product_id = r.product_id
      WHERE p.is_active = true
    `
    const params = []
    
    if (category) {
      params.push(category)
      query += ` AND p.category_id = $${params.length}`
    }
    
    if (brand) {
      params.push(brand)
      query += ` AND p.brand ILIKE $${params.length}`
    }
    
    if (minPrice) {
      params.push(minPrice)
      query += ` AND calculate_discounted_price(p.base_price, p.discount_percentage) >= $${params.length}`
    }
    
    if (maxPrice) {
      params.push(maxPrice)
      query += ` AND calculate_discounted_price(p.base_price, p.discount_percentage) <= $${params.length}`
    }
    
    if (search) {
      params.push(`%${search}%`)
      query += ` AND (p.name ILIKE $${params.length} OR p.description ILIKE $${params.length} OR p.brand ILIKE $${params.length})`
    }
    
    // Sorting with CASE-based logic
    switch (sort) {
      case 'price_asc':
        query += ' ORDER BY calculate_discounted_price(p.base_price, p.discount_percentage) ASC'
        break
      case 'price_desc':
        query += ' ORDER BY calculate_discounted_price(p.base_price, p.discount_percentage) DESC'
        break
      case 'rating':
        query += ' ORDER BY avg_rating DESC, review_count DESC'
        break
      case 'newest':
        query += ' ORDER BY p.created_at DESC'
        break
      default:
        query += ' ORDER BY p.created_at DESC'
    }
    
    params.push(limit, offset)
    query += ` LIMIT $${params.length - 1} OFFSET $${params.length}`
    
    const result = await pool.query(query, params)
    
    // Return just the products array for simplicity
    res.json(result.rows)
  } catch (error) {
    console.error('Error fetching products:', error)
    res.status(500).json({ message: 'Error fetching products', error: error.message })
  }
}

// Get product by ID with advanced SQL (CASE, subqueries, JOINs, PL/SQL functions)
export const getProductById = async (req, res) => {
  try {
    const { id } = req.params
    
    // Advanced SQL: Multiple subqueries, CASE statements, aggregates, PL/SQL functions
    const result = await pool.query(`
      SELECT 
        p.*,
        c.name as category_name,
        -- Using PL/SQL function to calculate discounted price
        calculate_discounted_price(p.base_price, p.discount_percentage) as final_price,
        -- Using PL/SQL function to get stock status
        get_stock_status(p.product_id) as stock_status,
        -- CASE statement for product condition/status
        CASE 
          WHEN p.stock_quantity = 0 THEN 'Out of Stock'
          WHEN p.stock_quantity < 10 THEN 'Limited Stock - Order Soon'
          WHEN p.discount_percentage > 20 THEN 'Great Deal Available'
          WHEN p.created_at > CURRENT_DATE - INTERVAL '30 days' THEN 'New Arrival'
          ELSE 'In Stock'
        END as product_status_message,
        -- CASE statement for savings calculation
        CASE 
          WHEN p.discount_percentage > 0 THEN 
            ROUND(p.base_price * p.discount_percentage / 100, 2)
          ELSE 0
        END as savings_amount,
        -- Subquery to get all images as JSON array
        (
          SELECT json_agg(json_build_object(
            'image_id', pi.image_id,
            'image_url', pi.image_url,
            'is_primary', pi.is_primary
          ))
          FROM product_images pi
          WHERE pi.product_id = p.product_id
          ORDER BY pi.is_primary DESC NULLS LAST, pi.image_id
        ) as images,
        -- Subquery to get primary image
        (
          SELECT image_url 
          FROM product_images 
          WHERE product_id = p.product_id 
          ORDER BY is_primary DESC NULLS LAST, image_id 
          LIMIT 1
        ) as image_url,
        -- Subquery for review statistics
        (
          SELECT json_build_object(
            'avg_rating', COALESCE(AVG(rating)::numeric(2,1), 0),
            'review_count', COUNT(*),
            'five_star', COUNT(*) FILTER (WHERE rating = 5),
            'four_star', COUNT(*) FILTER (WHERE rating = 4),
            'three_star', COUNT(*) FILTER (WHERE rating = 3),
            'two_star', COUNT(*) FILTER (WHERE rating = 2),
            'one_star', COUNT(*) FILTER (WHERE rating = 1)
          )
          FROM reviews
          WHERE product_id = p.product_id
        ) as review_stats,
        -- Subquery for total sales count
        (
          SELECT COALESCE(SUM(oi.quantity), 0)
          FROM order_items oi
          JOIN orders o ON oi.order_id = o.order_id
          WHERE oi.product_id = p.product_id
            AND o.order_status NOT IN ('cancelled', 'returned')
        ) as total_sold,
        -- CASE statement for shipping estimate
        CASE 
          WHEN p.stock_quantity > 0 THEN '2-3 business days'
          ELSE 'Out of stock'
        END as shipping_estimate
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      WHERE p.product_id = $1
    `, [id])
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' })
    }
    
    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error fetching product', error: error.message })
  }
}

export const createProduct = async (req, res) => {
  try {
    const { name, description, brand, model, base_price, discount_percentage, category_id, stock_quantity, image_url } = req.body
    
    if (!name || !base_price) {
      return res.status(400).json({ message: 'Product name and price are required' })
    }
    
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      
      // Insert product
      const productResult = await client.query(
        `INSERT INTO products (name, description, brand, model, base_price, discount_percentage, category_id, stock_quantity, is_active) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true) RETURNING *`,
        [name, description || null, brand || null, model || null, base_price, discount_percentage || 0, category_id || null, stock_quantity || 0]
      )
      
      const product = productResult.rows[0]
      
      // Insert product image if provided
      if (image_url) {
        await client.query(
          `INSERT INTO product_images (product_id, image_url, is_primary) VALUES ($1, $2, true)`,
          [product.product_id, image_url]
        )
      }
      
      await client.query('COMMIT')
      res.status(201).json(product)
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    console.error('Error creating product:', error)
    res.status(500).json({ message: 'Error creating product', error: error.message })
  }
}

export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params
    const { name, description, brand, model, base_price, discount_percentage, category_id, stock_quantity } = req.body
    
    const result = await pool.query(
      `UPDATE products 
       SET name = $1, description = $2, brand = $3, model = $4, base_price = $5, 
           discount_percentage = $6, category_id = $7, stock_quantity = $8, updated_at = CURRENT_TIMESTAMP 
       WHERE product_id = $9 RETURNING *`,
      [name, description, brand, model, base_price, discount_percentage || 0, category_id, stock_quantity || 0, id]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' })
    }
    
    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error updating product', error: error.message })
  }
}

export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params
    const result = await pool.query('DELETE FROM products WHERE product_id = $1 RETURNING *', [id])
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' })
    }
    
    res.json({ message: 'Product deleted successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Error deleting product', error: error.message })
  }
}

export const getFeaturedProducts = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, c.name as category_name,
             COALESCE(p.stock_quantity, 0) as stock_quantity,
             COALESCE(r.avg_rating, 0) as avg_rating,
             COALESCE(r.review_count, 0) as review_count,
             (SELECT image_url FROM product_images WHERE product_id = p.product_id AND is_primary = true LIMIT 1) as image_url
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN (
        SELECT product_id, AVG(rating)::numeric(2,1) as avg_rating, COUNT(*) as review_count
        FROM reviews GROUP BY product_id
      ) r ON p.product_id = r.product_id
      WHERE p.is_active = true
      ORDER BY r.avg_rating DESC NULLS LAST, p.created_at DESC
      LIMIT 12
    `)
    
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching featured products', error: error.message })
  }
}

export const getProductsByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params
    const { limit = 20 } = req.query
    
    const result = await pool.query(`
      SELECT p.*, c.name as category_name,
             COALESCE(p.stock_quantity, 0) as stock_quantity,
             COALESCE(r.avg_rating, 0) as avg_rating,
             COALESCE(r.review_count, 0) as review_count,
             (SELECT image_url FROM product_images WHERE product_id = p.product_id AND is_primary = true LIMIT 1) as image_url
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN (
        SELECT product_id, AVG(rating)::numeric(2,1) as avg_rating, COUNT(*) as review_count
        FROM reviews GROUP BY product_id
      ) r ON p.product_id = r.product_id
      WHERE p.category_id = $1 AND p.is_active = true
      ORDER BY p.created_at DESC
      LIMIT $2
    `, [categoryId, limit])
    
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching products', error: error.message })
  }
}

export const searchProducts = async (req, res) => {
  try {
    const { q } = req.query
    
    if (!q) {
      return res.json([])
    }
    
    const result = await pool.query(`
      SELECT p.product_id, p.name, p.base_price, p.image_url, p.brand, c.category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      WHERE p.name ILIKE $1 OR p.brand ILIKE $1 OR p.description ILIKE $1
      LIMIT 10
    `, [`%${q}%`])
    
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error searching products', error: error.message })
  }
}
