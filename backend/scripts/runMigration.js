import pool from '../config/database.js'
import { readFileSync } from 'fs'

try {
  const sql = readFileSync(new URL('../database/admin_invite_migration.sql', import.meta.url), 'utf8')
  await pool.query(sql)
  console.log('Migration completed successfully!')

  const t1 = await pool.query('SELECT column_name FROM information_schema.columns WHERE table_name = $1', ['admin_invites'])
  console.log('admin_invites columns:', t1.rows.map(r => r.column_name))

  const t2 = await pool.query('SELECT * FROM roles ORDER BY role_id')
  console.log('Roles:', t2.rows)
} catch (e) {
  console.error('Migration error:', e.message)
}
process.exit(0)
