import pool from '../config/database.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

async function runMigration() {
  try {
    console.log('Starting database migration for purchase flow fix...')
    
    // Read the migration SQL file
    const migrationSQL = fs.readFileSync(
      path.join(__dirname, '../database/fix_purchase_flow.sql'),
      'utf8'
    )
    
    // Execute the migration
    await pool.query(migrationSQL)
    
    console.log('✓ Migration completed successfully!')
    console.log('\nDatabase changes applied:')
    console.log('  1. Added payment_method column to payments table')
    console.log('  2. Renamed status to payment_status in payments table')
    console.log('  3. Ensured payment_status column exists')
    
    // Verify the changes
    const result = await pool.query(`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_name = 'payments'
      ORDER BY ordinal_position
    `)
    
    console.log('\nCurrent payments table structure:')
    console.table(result.rows)
    
    process.exit(0)
  } catch (error) {
    console.error('Migration failed:', error)
    process.exit(1)
  }
}

runMigration()
