import dotenv from 'dotenv'
dotenv.config()

import pool from '../config/database.js'

try {
  // Check tables
  const tables = await pool.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name"
  )
  console.log('=== TABLES ===')
  if (tables.rows.length === 0) {
    console.log('NO TABLES FOUND — schema not initialized!')
  } else {
    tables.rows.forEach(r => console.log(' -', r.table_name))
  }

  // Check roles
  try {
    const roles = await pool.query('SELECT * FROM roles')
    console.log('\n=== ROLES ===')
    console.log(roles.rows)
  } catch (e) {
    console.log('\n=== ROLES === table does not exist:', e.message)
  }

  // Check users
  try {
    const users = await pool.query('SELECT user_id, first_name, last_name, email, role_id FROM users')
    console.log('\n=== USERS ===')
    console.log(users.rows.length === 0 ? 'No users found' : users.rows)
  } catch (e) {
    console.log('\n=== USERS === table does not exist:', e.message)
  }

  // Try a test registration INSERT to see if the schema matches
  console.log('\n=== SCHEMA CHECK (users table columns) ===')
  try {
    const cols = await pool.query(
      "SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name='users' ORDER BY ordinal_position"
    )
    cols.rows.forEach(c => console.log(` ${c.column_name} (${c.data_type}, nullable=${c.is_nullable})`))
  } catch (e) {
    console.log('Could not read users columns:', e.message)
  }

} catch (e) {
  console.error('DB Error:', e.message)
} finally {
  await pool.end()
}
