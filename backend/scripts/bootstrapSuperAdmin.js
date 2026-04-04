/**
 * Bootstrap Super Admin Script
 * ────────────────────────────────────────────────────
 * Run this ONCE to create the very first super_admin account.
 * After that, new admins should be provisioned via the Admin Dashboard → Manage Team.
 *
 * Usage:
 *   node scripts/bootstrapSuperAdmin.js
 *
 * Environment:
 *   Reads DATABASE_URL / PG* vars from ../.env
 */
import dotenv from 'dotenv'
import bcrypt from 'bcryptjs'
import pool from '../config/database.js'
import readline from 'readline'

dotenv.config()

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const ask = (q) => new Promise(resolve => rl.question(q, resolve))

async function bootstrap() {
  console.log('\n╔══════════════════════════════════════════╗')
  console.log('║   OBSOLYX — Bootstrap Super Admin        ║')
  console.log('╚══════════════════════════════════════════╝\n')

  try {
    // Ensure super_admin role exists (role_id = 3)
    await pool.query(`INSERT INTO roles (role_name) VALUES ('super_admin') ON CONFLICT (role_name) DO NOTHING`)

    // Get role_id for super_admin
    const roleRes = await pool.query(`SELECT role_id FROM roles WHERE role_name = 'super_admin'`)
    if (roleRes.rows.length === 0) {
      console.error('❌ Could not find/create super_admin role.')
      process.exit(1)
    }
    const superAdminRoleId = roleRes.rows[0].role_id

    // Check if a super_admin already exists
    const existing = await pool.query(`SELECT user_id, email FROM users WHERE role_id = $1`, [superAdminRoleId])
    if (existing.rows.length > 0) {
      console.log(`⚠️  A Super Admin already exists: ${existing.rows[0].email} (user_id: ${existing.rows[0].user_id})`)
      const proceed = await ask('Create another one? (y/N): ')
      if (proceed.toLowerCase() !== 'y') {
        console.log('Aborted.')
        process.exit(0)
      }
    }

    // Collect info
    const firstName = await ask('First name: ')
    const lastName  = await ask('Last name:  ')
    const email     = await ask('Email:      ')
    const password  = await ask('Password:   ')

    if (!firstName || !lastName || !email || !password) {
      console.error('❌ All fields are required.')
      process.exit(1)
    }
    if (password.length < 8) {
      console.error('❌ Password must be at least 8 characters.')
      process.exit(1)
    }

    // Check email uniqueness
    const emailCheck = await pool.query(`SELECT user_id FROM users WHERE email = $1`, [email])
    if (emailCheck.rows.length > 0) {
      console.error(`❌ A user with email "${email}" already exists (user_id: ${emailCheck.rows[0].user_id}).`)
      const upgrade = await ask('Upgrade this user to super_admin? (y/N): ')
      if (upgrade.toLowerCase() === 'y') {
        await pool.query(`UPDATE users SET role_id = $1 WHERE email = $2`, [superAdminRoleId, email])
        console.log(`✅ User "${email}" upgraded to super_admin.`)
        process.exit(0)
      }
      process.exit(1)
    }

    // Hash password
    const salt = await bcrypt.genSalt(12)
    const hash = await bcrypt.hash(password, salt)

    // Insert
    const result = await pool.query(
      `INSERT INTO users (first_name, last_name, email, password_hash, role_id, is_verified)
       VALUES ($1, $2, $3, $4, $5, true)
       RETURNING user_id, email, role_id`,
      [firstName.trim(), lastName.trim(), email.trim().toLowerCase(), hash, superAdminRoleId]
    )

    const user = result.rows[0]
    console.log(`\n✅ Super Admin created successfully!`)
    console.log(`   user_id : ${user.user_id}`)
    console.log(`   email   : ${user.email}`)
    console.log(`   role_id : ${user.role_id} (super_admin)`)
    console.log(`\n🔐 You can now log in at the admin dashboard.\n`)
  } catch (error) {
    console.error('❌ Error:', error.message)
  } finally {
    rl.close()
    await pool.end()
  }
}

bootstrap()
