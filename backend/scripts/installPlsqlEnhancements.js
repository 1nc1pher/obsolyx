import pool from '../config/database.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

async function installEnhancements() {
  try {
    console.log('📦 Installing PL/SQL enhancements...\n')
    
    const sqlFile = path.join(__dirname, '../database/plsql_enhancements.sql')
    const sql = fs.readFileSync(sqlFile, 'utf8')
    
    await pool.query(sql)
    
    console.log('\n✅ All PL/SQL enhancements installed successfully!')
    console.log('   ✓ Functions: calculate_discounted_price, get_stock_status, calculate_order_totals, validate_coupon')
    console.log('   ✓ Procedures: process_order, update_order_status, generate_sales_report')
    console.log('   ✓ Triggers: product timestamps, stock validation, order automation')
    console.log('   ✓ Views: product catalog, order summary, top products, customer stats')
    
    await pool.end()
  } catch (error) {
    console.error('❌ Error installing enhancements:', error.message)
    process.exit(1)
  }
}

installEnhancements()
