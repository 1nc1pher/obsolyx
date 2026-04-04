import pool from '../config/database.js'
import { readFileSync } from 'fs'

try {
  const sql = readFileSync(new URL('../database/return_item_quantity_migration.sql', import.meta.url), 'utf8')
  await pool.query(sql)
  console.log('Return item quantity migration completed successfully!')

  const column = await pool.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_name = 'return_items'
      AND column_name = 'requested_quantity'
  `)

  const constraint = await pool.query(`
    SELECT constraint_name
    FROM information_schema.table_constraints
    WHERE table_name = 'return_items'
      AND constraint_name = 'return_items_requested_quantity_chk'
  `)

  console.log('requested_quantity exists:', column.rows.length > 0)
  console.log('requested_quantity check exists:', constraint.rows.length > 0)
} catch (error) {
  console.error('Migration failed:', error.message)
  process.exit(1)
}

process.exit(0)
