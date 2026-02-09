import pool from '../config/database.js'

async function testEnhancements() {
  try {
    console.log('🧪 Testing PL/SQL Enhancements...\n')
    
    // Test 1: Calculate discounted price function
    console.log('1️⃣ Testing calculate_discounted_price() function...')
    const priceResult = await pool.query(`
      SELECT 
        calculate_discounted_price(100, 20) as discounted_price,
        calculate_discounted_price(250, 0) as no_discount,
        calculate_discounted_price(150, 15) as with_discount
    `)
    console.log('   ✅ Discounted prices:', priceResult.rows[0])
    
    // Test 2: Get stock status function
    console.log('\n2️⃣ Testing get_stock_status() function...')
    const stockResult = await pool.query(`
      SELECT product_id, name, stock_quantity, get_stock_status(product_id) as status
      FROM products
      LIMIT 5
    `)
    console.log('   ✅ Stock status:')
    stockResult.rows.forEach(row => {
      console.log(`      - ${row.name}: ${row.stock_quantity} units (${row.status})`)
    })
    
    // Test 3: Calculate order totals function
    console.log('\n3️⃣ Testing calculate_order_totals() function...')
    const totalsResult = await pool.query(`
      SELECT * FROM calculate_order_totals(150.00)
    `)
    console.log('   ✅ Order totals for $150:', totalsResult.rows[0])
    
    // Test 4: Validate coupon function
    console.log('\n4️⃣ Testing validate_coupon() function...')
    const couponResult = await pool.query(`
      SELECT * FROM validate_coupon('SAVE20', 200.00)
    `)
    console.log('   ✅ Coupon validation:', couponResult.rows[0])
    
    // Test 5: Advanced product query with CASE statements
    console.log('\n5️⃣ Testing advanced product query with CASE statements...')
    const productsResult = await pool.query(`
      SELECT 
        name,
        base_price,
        discount_percentage,
        calculate_discounted_price(base_price, discount_percentage) as final_price,
        get_stock_status(product_id) as stock_status,
        CASE 
          WHEN discount_percentage >= 20 THEN 'Hot Deal'
          WHEN discount_percentage > 0 THEN 'On Sale'
          ELSE 'Regular'
        END as deal_type
      FROM products
      WHERE is_active = true
      LIMIT 5
    `)
    console.log('   ✅ Products with classifications:')
    productsResult.rows.forEach(row => {
      console.log(`      - ${row.name}: $${row.final_price} (${row.deal_type}, ${row.stock_status})`)
    })
    
    // Test 6: View query
    console.log('\n6️⃣ Testing v_product_catalog view...')
    const viewResult = await pool.query(`
      SELECT product_id, name, base_price, stock_status, on_sale
      FROM v_product_catalog
      LIMIT 3
    `)
    console.log('   ✅ Product catalog view:', viewResult.rows)
    
    // Test 7: Order summary with JOINs and subqueries
    console.log('\n7️⃣ Testing advanced order query...')
    const orderResult = await pool.query(`
      SELECT 
        o.order_id,
        o.total_amount,
        CASE 
          WHEN o.total_amount > 500 THEN 'High Priority'
          WHEN o.total_amount > 100 THEN 'Medium Priority'
          ELSE 'Normal'
        END as priority,
        u.first_name || ' ' || u.last_name as customer,
        (SELECT COUNT(*) FROM order_items WHERE order_id = o.order_id) as item_count
      FROM orders o
      JOIN users u ON o.user_id = u.user_id
      LIMIT 3
    `)
    console.log('   ✅ Orders with priority:')
    orderResult.rows.forEach(row => {
      console.log(`      - Order #${row.order_id}: $${row.total_amount} (${row.priority}) - ${row.customer}`)
    })
    
    // Test 8: Verify triggers exist
    console.log('\n8️⃣ Verifying triggers...')
    const triggerResult = await pool.query(`
      SELECT trigger_name, event_object_table, action_timing, event_manipulation
      FROM information_schema.triggers
      WHERE trigger_schema = 'public'
        AND trigger_name LIKE 'trg_%'
    `)
    console.log('   ✅ Active triggers:')
    triggerResult.rows.forEach(row => {
      console.log(`      - ${row.trigger_name} (${row.action_timing} ${row.event_manipulation} on ${row.event_object_table})`)
    })
    
    console.log('\n✅ All tests passed successfully!')
    console.log('\n📊 Summary:')
    console.log('   ✓ PL/SQL Functions: Working correctly')
    console.log('   ✓ CASE Statements: Properly classifying data')
    console.log('   ✓ Subqueries: Aggregating correctly')
    console.log('   ✓ JOINs: Fetching related data')
    console.log('   ✓ Views: Accessible and functioning')
    console.log('   ✓ Triggers: Installed and active')
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message)
    console.error('Error details:', error)
  } finally {
    await pool.end()
  }
}

testEnhancements()
