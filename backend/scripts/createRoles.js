import pool from '../config/database.js'

const createRolesTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS roles (
        role_id SERIAL PRIMARY KEY,
        role_name VARCHAR(50) UNIQUE NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)
    
    await pool.query(`
      INSERT INTO roles (role_id, role_name, description) 
      VALUES 
        (1, 'user', 'Regular user'),
        (2, 'admin', 'Administrator')
      ON CONFLICT (role_name) DO NOTHING
    `)
    
    console.log('✅ Roles table created successfully')
    console.log('   - Role 1: user')
    console.log('   - Role 2: admin')
  } catch (error) {
    console.error('❌ Error creating roles table:', error.message)
  } finally {
    await pool.end()
  }
}

createRolesTable()
