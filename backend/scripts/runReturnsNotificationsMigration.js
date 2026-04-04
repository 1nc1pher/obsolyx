import pool from '../config/database.js'
import { readFileSync } from 'fs'

try {
  const sql = readFileSync(new URL('../database/returns_notifications_migration.sql', import.meta.url), 'utf8')
  await pool.query(sql)
  console.log('Returns + notifications migration completed successfully!')

  const returnsColumns = await pool.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_name = 'returns'
      AND column_name IN (
        'requested_by',
        'customer_message',
        'admin_message',
        'admin_action',
        'replacement_product_id',
        'resolved_by',
        'resolved_at'
      )
    ORDER BY column_name
  `)

  const notificationColumns = await pool.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_name = 'notifications'
      AND column_name IN ('related_order_id', 'related_return_id')
    ORDER BY column_name
  `)

  console.log('Returns columns:', returnsColumns.rows.map((r) => r.column_name))
  console.log('Notification columns:', notificationColumns.rows.map((r) => r.column_name))
} catch (error) {
  console.error('Migration failed:', error.message)
  process.exit(1)
}

process.exit(0)
