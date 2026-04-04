import pool from '../config/database.js'
import { readFileSync } from 'fs'

try {
  const sql = readFileSync(new URL('../database/delivery_assignments_returns_migration.sql', import.meta.url), 'utf8')
  await pool.query(sql)
  console.log('Delivery assignments returns migration completed successfully!')

  const columns = await pool.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_name = 'returns'
      AND column_name IN ('delivery_person_id', 'delivery_assigned_at')
    ORDER BY column_name
  `)
  console.log('Returns delivery columns:', columns.rows.map((r) => r.column_name))
} catch (error) {
  console.error('Migration failed:', error.message)
  process.exit(1)
}

process.exit(0)
