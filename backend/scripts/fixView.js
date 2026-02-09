import pool from '../config/database.js'

async function fixView() {
  try {
    console.log('Recreating v_product_catalog view...')
    
    await pool.query('DROP VIEW IF EXISTS v_product_catalog CASCADE')
    console.log('✓ Old view dropped')
    
    await pool.query(`
      CREATE OR REPLACE VIEW v_product_catalog AS
      SELECT 
        p.product_id,
        p.name,
        p.brand,
        c.name as category_name,
        p.base_price,
        p.discount_percentage,
        p.stock_quantity,
        CASE 
          WHEN p.stock_quantity = 0 THEN 'Out of Stock'
          WHEN p.stock_quantity < 10 THEN 'Low Stock'
          WHEN p.stock_quantity < 50 THEN 'In Stock'
          ELSE 'Available'
        END as stock_status,
        CASE 
          WHEN p.discount_percentage > 0 THEN TRUE
          ELSE FALSE
        END as on_sale,
        COALESCE(AVG(r.rating), 0) as avg_rating,
        COUNT(r.review_id) as review_count,
        (SELECT image_url FROM product_images WHERE product_id = p.product_id LIMIT 1) as image_url
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN reviews r ON p.product_id = r.product_id
      GROUP BY p.product_id, p.name, p.brand, c.name, p.base_price, 
               p.discount_percentage, p.stock_quantity
    `)
    console.log('✓ View recreated successfully')
    
    await pool.end()
  } catch (error) {
    console.error('Error:', error.message)
  }
}

fixView()
