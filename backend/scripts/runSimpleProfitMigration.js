import pool from '../config/database.js'
import { readFileSync } from 'fs'

try {
  const sql = readFileSync(new URL('../database/simple_profit_migration.sql', import.meta.url), 'utf8')
  await pool.query(sql)
  console.log('Simple profit migration completed successfully!')

  const productColumn = await pool.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_name = 'products'
      AND column_name = 'purchase_cost'
  `)

  const orderItemColumn = await pool.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_name = 'order_items'
      AND column_name = 'unit_cost_at_purchase'
  `)

  console.log('products.purchase_cost exists:', productColumn.rows.length > 0)
  console.log('order_items.unit_cost_at_purchase exists:', orderItemColumn.rows.length > 0)
} catch (error) {
  console.error('Simple profit migration failed:', error.message)
  process.exit(1)
}

process.exit(0)
