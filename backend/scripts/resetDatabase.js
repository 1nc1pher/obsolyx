import dotenv from 'dotenv'
dotenv.config()

import pool from '../config/database.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const dbDir = path.join(__dirname, '..', 'database')

async function resetDatabase() {
  const client = await pool.connect()
  
  try {
    console.log('=== DROPPING ALL EXISTING TABLES ===')
    // Drop all tables in correct dependency order
    await client.query(`
      DROP TABLE IF EXISTS 
        return_items, returns, shipments, payments, payment_methods,
        order_items, orders, wishlist_items, wishlists, 
        cart_items, shopping_cart, carts,
        product_specifications, specifications, product_images, 
        inventory, products, categories, addresses,
        notifications, shipping_methods,
        users, roles
      CASCADE
    `)
    console.log('All tables dropped.\n')

    // Run schema.sql
    console.log('=== RUNNING schema.sql ===')
    const schemaSql = fs.readFileSync(path.join(dbDir, 'schema.sql'), 'utf-8')
    await client.query(schemaSql)
    console.log('schema.sql executed successfully.\n')

    // Run PL/SQL enhancements
    console.log('=== RUNNING plsql_enhancements.sql ===')
    const plsqlSql = fs.readFileSync(path.join(dbDir, 'plsql_enhancements.sql'), 'utf-8')
    await client.query(plsqlSql)
    console.log('PL/SQL enhancements installed.\n')

    // Verify tables
    const tables = await client.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name"
    )
    console.log('=== TABLES CREATED ===')
    tables.rows.forEach(r => console.log(' -', r.table_name))

    // Verify roles
    const roles = await client.query('SELECT * FROM roles')
    console.log('\n=== ROLES ===')
    console.log(roles.rows)

    // Verify user columns
    const cols = await client.query(
      "SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name='users' ORDER BY ordinal_position"
    )
    console.log('\n=== USERS TABLE COLUMNS ===')
    cols.rows.forEach(c => console.log(` ${c.column_name} (${c.data_type}, nullable=${c.is_nullable})`))

    console.log('\n=== DATABASE RESET COMPLETE ===')
    console.log('You can now register users and use the app!')
    
  } catch (error) {
    console.error('ERROR:', error.message)
    if (error.position) {
      console.error('SQL position:', error.position)
    }
  } finally {
    client.release()
    await pool.end()
  }
}

resetDatabase()
