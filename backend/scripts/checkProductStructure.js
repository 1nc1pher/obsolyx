import pool from '../config/database.js'

async function checkProductStructure() {
  console.log('=== Checking Product Data Structure ===\n')
  
  try {
    // Get a sample product
    const result = await pool.query(`
      SELECT p.*, c.name as category_name,
             (SELECT image_url FROM product_images WHERE product_id = p.product_id AND is_primary = true LIMIT 1) as image_url
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      WHERE p.is_active = true
      LIMIT 1
    `)
    
    if (result.rows.length === 0) {
      console.log('No products found!')
      await pool.end()
      return
    }
    
    const product = result.rows[0]
    console.log('Sample product object:')
    console.log(JSON.stringify(product, null, 2))
    console.log('\nProduct keys:', Object.keys(product))
    console.log('\nChecking key fields:')
    console.log(`  - product_id: ${product.product_id} (type: ${typeof product.product_id})`)
    console.log(`  - name: ${product.name}`)
    console.log(`  - base_price: ${product.base_price} (type: ${typeof product.base_price})`)
    console.log(`  - stock_quantity: ${product.stock_quantity}`)
    
  } catch (error) {
    console.error('Error:', error.message)
  } finally {
    await pool.end()
  }
}

checkProductStructure()
