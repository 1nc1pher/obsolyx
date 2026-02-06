import pool from '../config/database.js'

const checkAndAddRoleId = async () => {
  try {
    // Check if role_id column exists
    const checkColumn = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'role_id'
    `)
    
    if (checkColumn.rows.length === 0) {
      console.log('Adding role_id column to users table...')
      
      // Add role_id column with foreign key
      await pool.query(`
        ALTER TABLE users 
        ADD COLUMN role_id INTEGER DEFAULT 1 REFERENCES roles(role_id) ON DELETE RESTRICT
      `)
      
      console.log('✅ role_id column added successfully')
    } else {
      console.log('✅ role_id column already exists')
    }
    
    // Check if is_admin column exists and should be removed
    const checkIsAdmin = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'is_admin'
    `)
    
    if (checkIsAdmin.rows.length > 0) {
      console.log('Removing old is_admin column...')
      await pool.query('ALTER TABLE users DROP COLUMN is_admin')
      console.log('✅ is_admin column removed')
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message)
  } finally {
    await pool.end()
  }
}

checkAndAddRoleId()
