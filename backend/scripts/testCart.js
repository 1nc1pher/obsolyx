import pool from '../config/database.js'

async function testCart() {
  console.log('=== Testing Cart Functionality ===\n')
  
  try {
    // 1. Check if products exist
    console.log('1. Checking products in database...')
    const productsResult = await pool.query('SELECT product_id, name FROM products LIMIT 5')
    console.log(`Found ${productsResult.rows.length} products:`)
    productsResult.rows.forEach(p => console.log(`  - ID: ${p.product_id}, Name: ${p.name}`))
    
    if (productsResult.rows.length === 0) {
      console.log('\n❌ No products found! Run seedProducts.js first.')
      await pool.end()
      return
    }
    
    // 2. Check if users exist
    console.log('\n2. Checking users in database...')
    const usersResult = await pool.query('SELECT user_id, email FROM users LIMIT 3')
    console.log(`Found ${usersResult.rows.length} users:`)
    usersResult.rows.forEach(u => console.log(`  - ID: ${u.user_id}, Email: ${u.email}`))
    
    if (usersResult.rows.length === 0) {
      console.log('\n❌ No users found! Register a user first.')
      await pool.end()
      return
    }
    
    const testUserId = usersResult.rows[0].user_id
    const testProductId = productsResult.rows[0].product_id
    
    console.log(`\n3. Testing add to cart for user ${testUserId}, product ${testProductId}...`)
    
    // 3. Get or create cart
    let cartResult = await pool.query(
      'SELECT * FROM shopping_cart WHERE user_id = $1',
      [testUserId]
    )
    
    if (cartResult.rows.length === 0) {
      console.log('   Creating new cart...')
      cartResult = await pool.query(
        'INSERT INTO shopping_cart (user_id) VALUES ($1) RETURNING *',
        [testUserId]
      )
    }
    
    const cartId = cartResult.rows[0].cart_id
    console.log(`   Cart ID: ${cartId}`)
    
    // 4. Check if product exists (same validation as controller)
    const productCheck = await pool.query(
      'SELECT product_id FROM products WHERE product_id = $1',
      [testProductId]
    )
    
    if (productCheck.rows.length === 0) {
      console.log(`   ❌ Product ${testProductId} not found!`)
    } else {
      console.log(`   ✅ Product ${testProductId} found`)
    }
    
    // 5. Try to add to cart
    console.log('\n4. Adding product to cart...')
    const existingItem = await pool.query(
      'SELECT * FROM cart_items WHERE cart_id = $1 AND product_id = $2',
      [cartId, testProductId]
    )
    
    let result
    if (existingItem.rows.length > 0) {
      console.log('   Product already in cart, updating quantity...')
      result = await pool.query(
        `UPDATE cart_items SET quantity = quantity + $1, added_at = CURRENT_TIMESTAMP
         WHERE cart_id = $2 AND product_id = $3 RETURNING *`,
        [1, cartId, testProductId]
      )
    } else {
      console.log('   Adding new product to cart...')
      result = await pool.query(
        `INSERT INTO cart_items (cart_id, product_id, quantity) 
         VALUES ($1, $2, $3) RETURNING *`,
        [cartId, testProductId, 1]
      )
    }
    
    console.log('   ✅ Success! Cart item:', result.rows[0])
    
    // 6. Verify cart contents
    console.log('\n5. Fetching cart contents...')
    const cartItems = await pool.query(`
      SELECT ci.*, p.name, p.base_price
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.product_id
      WHERE ci.cart_id = $1
    `, [cartId])
    
    console.log(`Cart contains ${cartItems.rows.length} items:`)
    cartItems.rows.forEach(item => {
      console.log(`  - ${item.name} x${item.quantity} @ $${item.base_price}`)
    })
    
    console.log('\n✅ All tests passed! Cart functionality is working.')
    
  } catch (error) {
    console.error('\n❌ Error:', error.message)
    console.error('Stack:', error.stack)
  } finally {
    await pool.end()
  }
}

testCart()
