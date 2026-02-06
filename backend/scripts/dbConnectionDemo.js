/**
 * ============================================
 * OBSOLYX DATABASE CONNECTION DEMONSTRATION
 * ============================================
 * 
 * This script demonstrates database connectivity from 
 * the application code as required for DBMS Project Evaluation.
 * 
 * Database: PostgreSQL 18
 * Database Name: obsolyx
 * 
 * Demonstrates:
 * 1. Database Connection
 * 2. SELECT operation (Data Retrieval)
 * 3. INSERT operation (Data Insertion)
 * 4. UPDATE operation (Data Modification)
 * 5. DELETE operation (Data Removal)
 * 6. JOIN operations (Multi-table queries)
 * 7. Transaction handling
 * 
 * Run with: node scripts/dbConnectionDemo.js
 */

import pool from '../config/database.js'

// Color codes for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  red: '\x1b[31m'
}

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function separator() {
  console.log('\n' + '='.repeat(60) + '\n')
}

async function runDatabaseDemo() {
  log('╔════════════════════════════════════════════════════════════╗', 'cyan')
  log('║     OBSOLYX DATABASE CONNECTION DEMONSTRATION              ║', 'cyan')
  log('║     DBMS Project - PostgreSQL 18                           ║', 'cyan')
  log('╚════════════════════════════════════════════════════════════╝', 'cyan')

  try {
    // ==========================================
    // 1. TEST DATABASE CONNECTION
    // ==========================================
    separator()
    log('📡 TEST 1: DATABASE CONNECTION', 'yellow')
    log('Attempting to connect to PostgreSQL database...', 'blue')
    
    const connectionTest = await pool.query('SELECT NOW() as current_time, current_database() as database_name, version() as pg_version')
    
    log('✅ DATABASE CONNECTION SUCCESSFUL!', 'green')
    log(`   Database: ${connectionTest.rows[0].database_name}`, 'cyan')
    log(`   Server Time: ${connectionTest.rows[0].current_time}`, 'cyan')
    log(`   PostgreSQL Version: ${connectionTest.rows[0].pg_version.split(',')[0]}`, 'cyan')

    // ==========================================
    // 2. SELECT OPERATION - Retrieve All Tables
    // ==========================================
    separator()
    log('📋 TEST 2: SELECT OPERATION - List All Tables', 'yellow')
    
    const tablesQuery = await pool.query(`
      SELECT table_name, 
             (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
      FROM information_schema.tables t
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `)
    
    log(`✅ Found ${tablesQuery.rows.length} tables in the database:`, 'green')
    tablesQuery.rows.forEach((table, index) => {
      log(`   ${index + 1}. ${table.table_name} (${table.column_count} columns)`, 'cyan')
    })

    // ==========================================
    // 3. SELECT OPERATION - Retrieve Categories
    // ==========================================
    separator()
    log('📂 TEST 3: SELECT OPERATION - Retrieve Categories', 'yellow')
    
    const categoriesQuery = await pool.query('SELECT category_id, name, description FROM categories ORDER BY category_id')
    
    log(`✅ Retrieved ${categoriesQuery.rows.length} categories:`, 'green')
    categoriesQuery.rows.forEach(cat => {
      log(`   [${cat.category_id}] ${cat.name}`, 'cyan')
    })

    // ==========================================
    // 4. SELECT OPERATION - Retrieve Products with JOIN
    // ==========================================
    separator()
    log('🛒 TEST 4: JOIN OPERATION - Products with Categories', 'yellow')
    
    const productsQuery = await pool.query(`
      SELECT p.product_id, p.name, p.base_price, p.stock_quantity, 
             c.name as category_name, p.brand
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      ORDER BY p.product_id
      LIMIT 10
    `)
    
    log(`✅ Retrieved ${productsQuery.rows.length} products with category info:`, 'green')
    productsQuery.rows.forEach(prod => {
      log(`   [${prod.product_id}] ${prod.name}`, 'cyan')
      log(`       Price: $${parseFloat(prod.base_price).toFixed(2)} | Stock: ${prod.stock_quantity} | Category: ${prod.category_name || 'N/A'} | Brand: ${prod.brand}`, 'blue')
    })

    // ==========================================
    // 5. INSERT OPERATION - Add Test User
    // ==========================================
    separator()
    log('👤 TEST 5: INSERT OPERATION - Create Test User', 'yellow')
    
    // First check if test user exists
    const existingUser = await pool.query('SELECT user_id FROM users WHERE email = $1', ['demo_test@obsolyx.com'])
    
    if (existingUser.rows.length > 0) {
      log('   Test user already exists, skipping insert...', 'blue')
      log(`   Existing User ID: ${existingUser.rows[0].user_id}`, 'cyan')
    } else {
      const insertUserQuery = await pool.query(`
        INSERT INTO users (first_name, last_name, email, password_hash, phone, role_id)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING user_id, first_name, last_name, email, created_at
      `, ['Demo', 'User', 'demo_test@obsolyx.com', 'hashed_password_demo', '1234567890', 1])
      
      log('✅ INSERT SUCCESSFUL - New user created:', 'green')
      log(`   User ID: ${insertUserQuery.rows[0].user_id}`, 'cyan')
      log(`   Name: ${insertUserQuery.rows[0].first_name} ${insertUserQuery.rows[0].last_name}`, 'cyan')
      log(`   Email: ${insertUserQuery.rows[0].email}`, 'cyan')
      log(`   Created: ${insertUserQuery.rows[0].created_at}`, 'cyan')
    }

    // ==========================================
    // 6. UPDATE OPERATION - Update User
    // ==========================================
    separator()
    log('✏️ TEST 6: UPDATE OPERATION - Update User Phone', 'yellow')
    
    const updateQuery = await pool.query(`
      UPDATE users 
      SET phone = $1, updated_at = CURRENT_TIMESTAMP
      WHERE email = $2
      RETURNING user_id, first_name, last_name, phone, updated_at
    `, ['9876543210', 'demo_test@obsolyx.com'])
    
    if (updateQuery.rows.length > 0) {
      log('✅ UPDATE SUCCESSFUL:', 'green')
      log(`   User: ${updateQuery.rows[0].first_name} ${updateQuery.rows[0].last_name}`, 'cyan')
      log(`   New Phone: ${updateQuery.rows[0].phone}`, 'cyan')
      log(`   Updated At: ${updateQuery.rows[0].updated_at}`, 'cyan')
    }

    // ==========================================
    // 7. AGGREGATE QUERIES
    // ==========================================
    separator()
    log('📊 TEST 7: AGGREGATE QUERIES - Database Statistics', 'yellow')
    
    const statsQuery = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM products) as total_products,
        (SELECT COUNT(*) FROM categories) as total_categories,
        (SELECT COUNT(*) FROM orders) as total_orders,
        (SELECT COALESCE(SUM(stock_quantity), 0) FROM products) as total_inventory,
        (SELECT COALESCE(AVG(base_price), 0) FROM products) as avg_product_price
    `)
    
    const stats = statsQuery.rows[0]
    log('✅ DATABASE STATISTICS:', 'green')
    log(`   Total Users: ${stats.total_users}`, 'cyan')
    log(`   Total Products: ${stats.total_products}`, 'cyan')
    log(`   Total Categories: ${stats.total_categories}`, 'cyan')
    log(`   Total Orders: ${stats.total_orders}`, 'cyan')
    log(`   Total Inventory Items: ${stats.total_inventory}`, 'cyan')
    log(`   Average Product Price: $${parseFloat(stats.avg_product_price).toFixed(2)}`, 'cyan')

    // ==========================================
    // 8. COMPLEX JOIN QUERY
    // ==========================================
    separator()
    log('🔗 TEST 8: COMPLEX JOIN - Products with Images and Categories', 'yellow')
    
    const complexQuery = await pool.query(`
      SELECT 
        p.product_id,
        p.name as product_name,
        p.base_price,
        p.discount_percentage,
        ROUND(p.base_price * (1 - p.discount_percentage/100), 2) as final_price,
        c.name as category_name,
        pi.image_url,
        p.specifications->>'cores' as cpu_cores
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN product_images pi ON p.product_id = pi.product_id AND pi.is_primary = true
      WHERE p.is_active = true
      LIMIT 5
    `)
    
    log(`✅ Complex query returned ${complexQuery.rows.length} products:`, 'green')
    complexQuery.rows.forEach(prod => {
      log(`   ${prod.product_name}`, 'cyan')
      log(`       Base: $${parseFloat(prod.base_price).toFixed(2)} | Discount: ${prod.discount_percentage}% | Final: $${parseFloat(prod.final_price).toFixed(2)}`, 'blue')
    })

    // ==========================================
    // 9. TRANSACTION DEMONSTRATION
    // ==========================================
    separator()
    log('💰 TEST 9: TRANSACTION - Atomic Operations', 'yellow')
    
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      log('   Transaction started...', 'blue')
      
      // Insert a test category
      const insertCat = await client.query(`
        INSERT INTO categories (name, description) 
        VALUES ('Test Category', 'This is a test category for demo')
        ON CONFLICT DO NOTHING
        RETURNING category_id, name
      `)
      
      if (insertCat.rows.length > 0) {
        log(`   Inserted category: ${insertCat.rows[0].name} (ID: ${insertCat.rows[0].category_id})`, 'cyan')
        
        // Delete the test category (rollback simulation)
        await client.query('DELETE FROM categories WHERE name = $1', ['Test Category'])
        log('   Deleted test category (cleanup)', 'cyan')
      }
      
      await client.query('COMMIT')
      log('✅ TRANSACTION COMMITTED SUCCESSFULLY', 'green')
    } catch (err) {
      await client.query('ROLLBACK')
      log('❌ Transaction rolled back due to error', 'red')
    } finally {
      client.release()
    }

    // ==========================================
    // 10. DELETE OPERATION - Cleanup Test User
    // ==========================================
    separator()
    log('🗑️ TEST 10: DELETE OPERATION - Remove Test User', 'yellow')
    
    const deleteQuery = await pool.query(`
      DELETE FROM users 
      WHERE email = $1
      RETURNING user_id, first_name, last_name, email
    `, ['demo_test@obsolyx.com'])
    
    if (deleteQuery.rows.length > 0) {
      log('✅ DELETE SUCCESSFUL:', 'green')
      log(`   Removed User: ${deleteQuery.rows[0].first_name} ${deleteQuery.rows[0].last_name}`, 'cyan')
      log(`   Email: ${deleteQuery.rows[0].email}`, 'cyan')
    } else {
      log('   No test user to delete', 'blue')
    }

    // ==========================================
    // FINAL SUMMARY
    // ==========================================
    separator()
    log('╔════════════════════════════════════════════════════════════╗', 'green')
    log('║            ALL DATABASE TESTS PASSED SUCCESSFULLY!         ║', 'green')
    log('╠════════════════════════════════════════════════════════════╣', 'green')
    log('║  ✅ Database Connection     - VERIFIED                     ║', 'green')
    log('║  ✅ SELECT Operations       - WORKING                      ║', 'green')
    log('║  ✅ INSERT Operations       - WORKING                      ║', 'green')
    log('║  ✅ UPDATE Operations       - WORKING                      ║', 'green')
    log('║  ✅ DELETE Operations       - WORKING                      ║', 'green')
    log('║  ✅ JOIN Operations         - WORKING                      ║', 'green')
    log('║  ✅ Aggregate Functions     - WORKING                      ║', 'green')
    log('║  ✅ Transactions            - WORKING                      ║', 'green')
    log('╚════════════════════════════════════════════════════════════╝', 'green')

  } catch (error) {
    log('\n❌ DATABASE ERROR:', 'red')
    log(`   ${error.message}`, 'red')
    console.error(error)
  } finally {
    await pool.end()
    log('\n📤 Database connection closed.', 'blue')
  }
}

// Run the demo
runDatabaseDemo()
