import pool from '../config/database.js'
import { readFileSync } from 'fs'

try {
  const sql = readFileSync(new URL('../database/delivery_workflow_migration.sql', import.meta.url), 'utf8')
  await pool.query(sql)
  console.log('Delivery workflow migration completed successfully!')

  const roles = await pool.query('SELECT role_id, role_name FROM roles ORDER BY role_id')
  console.log('Roles:', roles.rows)

  const deliveryColumns = await pool.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_name = 'orders'
      AND column_name IN (
        'delivery_person_id',
        'delivery_fee',
        'delivery_commission',
        'order_tracking_id',
        'delivery_picked_at',
        'delivered_at',
        'customer_confirmed_at',
        'delivery_payment_status'
      )
    ORDER BY column_name
  `)
  console.log('Delivery columns on orders:', deliveryColumns.rows.map((r) => r.column_name))
} catch (error) {
  console.error('Migration failed:', error.message)
  process.exit(1)
}

process.exit(0)
