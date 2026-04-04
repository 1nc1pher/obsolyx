import pool from '../config/database.js'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import { sendPasswordResetEmail } from '../services/emailService.js'

const normalizeRoleKey = (user) => {
  const roleName = String(user.role_name || '').toLowerCase()
  if (roleName === 'delivery_man') return 'delivery_man'
  if (roleName === 'admin' || roleName === 'super_admin') return 'admin'
  if (roleName === 'buyer' || roleName === 'user') return 'buyer'

  if (user.is_delivery_man) return 'delivery_man'
  if (user.is_admin || user.is_super_admin) return 'admin'
  return 'buyer'
}

const buildUserPayload = (user) => {
  const roleId = Number(user.role_id)
  const normalizedRole = normalizeRoleKey(user)
  const roleName = String(user.role_name || '').toLowerCase()
  const isAdmin = roleName === 'admin' || roleName === 'super_admin' || Boolean(user.is_admin)
  const isSuperAdmin = roleName === 'super_admin' || Boolean(user.is_super_admin)
  const isDelivery = roleName === 'delivery_man' || Boolean(user.is_delivery_man)

  return {
    id: user.user_id,
    first_name: user.first_name,
    last_name: user.last_name,
    name: `${user.first_name} ${user.last_name}`,
    email: user.email,
    phone: user.phone,
    role_id: roleId,
    is_admin: isAdmin,
    is_super_admin: isSuperAdmin,
    is_delivery_man: isDelivery,
    role: normalizedRole
  }
}

const resolveRoleId = async (requestedRoleKey) => {
  const key = (requestedRoleKey || 'buyer').toString().trim().toLowerCase()
  const roleCandidates = {
    buyer: ['buyer', 'user'],
    admin: ['admin'],
    delivery_man: ['delivery_man']
  }
  const candidates = roleCandidates[key] || roleCandidates.buyer

  for (const roleName of candidates) {
    const roleResult = await pool.query('SELECT role_id FROM roles WHERE role_name = $1 LIMIT 1', [roleName])
    if (roleResult.rows.length > 0) {
      return Number(roleResult.rows[0].role_id)
    }
  }

  const preferredRoleName = candidates[0]
  const created = await pool.query(
    'INSERT INTO roles (role_name) VALUES ($1) ON CONFLICT (role_name) DO NOTHING RETURNING role_id',
    [preferredRoleName]
  )
  if (created.rows.length > 0) {
    return Number(created.rows[0].role_id)
  }

  const fallback = await pool.query('SELECT role_id FROM roles WHERE role_name = $1 LIMIT 1', [preferredRoleName])
  if (fallback.rows.length > 0) {
    return Number(fallback.rows[0].role_id)
  }

  return 1
}

// Register a new user
export const registerUser = async (req, res) => {
  try {
    const { first_name, last_name, email, password, phone } = req.body
    
    // Validate required fields
    if (!first_name || !last_name || !email || !password) {
      return res.status(400).json({ message: 'Please provide all required fields' })
    }
    
    // Check if user already exists
    const userExists = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    )
    
    if (userExists.rows.length > 0) {
      return res.status(400).json({ message: 'User with this email already exists' })
    }
    
    // Hash password
    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(password, salt)
    
    // Public signup is buyer-only. Admin/delivery accounts must be invite-based.
    const resolvedRoleId = await resolveRoleId('buyer')

    const result = await pool.query(
      `INSERT INTO users (first_name, last_name, email, password_hash, phone, role_id) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING user_id, first_name, last_name, email, phone, role_id, created_at`,
      [first_name, last_name, email, hashedPassword, phone || null, resolvedRoleId]
    )
    
    const roleInfo = await pool.query('SELECT role_name FROM roles WHERE role_id = $1', [result.rows[0].role_id])
    const user = {
      ...result.rows[0],
      role_name: roleInfo.rows[0]?.role_name || null
    }
    const userPayload = buildUserPayload(user)
    
    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.user_id,
        email: user.email,
        role_id: user.role_id,
        role: userPayload.role,
        is_admin: userPayload.is_admin,
        is_super_admin: userPayload.is_super_admin,
        is_delivery_man: userPayload.is_delivery_man
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )
    
    res.status(201).json({
      message: 'Registration successful',
      token,
      user: userPayload
    })
  } catch (error) {
    console.error('Registration error:', error)
    res.status(500).json({ message: 'Error registering user', error: error.message })
  }
}

// Login user
export const loginUser = async (req, res) => {
  try {
    const { email, password, role } = req.body
    
    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' })
    }
    
    // Check if user exists
    const result = await pool.query(
      `SELECT u.*, r.role_name
       FROM users u
       LEFT JOIN roles r ON u.role_id = r.role_id
       WHERE u.email = $1`,
      [email]
    )
    
    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }
    
    const user = result.rows[0]
    
    // Verify password
    const isMatch = await bcrypt.compare(password, user.password_hash)
    
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }
    
    // Enforce selected login type if provided from UI.
    if (role) {
      const selectedRole = role.toString().trim().toLowerCase()
      const normalizedRole = normalizeRoleKey(user)
      const roleAllowed =
        (selectedRole === 'buyer' && normalizedRole === 'buyer') ||
        (selectedRole === 'admin' && normalizedRole === 'admin') ||
        (selectedRole === 'delivery_man' && normalizedRole === 'delivery_man')

      if (!roleAllowed) {
        return res.status(403).json({ message: `This account is not allowed to sign in as ${selectedRole}.` })
      }
    }

    const userPayload = buildUserPayload(user)

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.user_id,
        email: user.email,
        role_id: user.role_id,
        role: userPayload.role,
        is_admin: userPayload.is_admin,
        is_super_admin: userPayload.is_super_admin,
        is_delivery_man: userPayload.is_delivery_man
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )
    
    res.json({
      message: 'Login successful',
      token,
      user: userPayload
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ message: 'Error logging in', error: error.message })
  }
}

// Get user profile
export const getUserProfile = async (req, res) => {
  try {
    const userId = req.user.id
    
    const result = await pool.query(
      `SELECT u.user_id, u.first_name, u.last_name, u.email, u.phone, u.profile_image, u.role_id, u.created_at, r.role_name
       FROM users u
       LEFT JOIN roles r ON u.role_id = r.role_id
       WHERE u.user_id = $1`,
      [userId]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    const user = result.rows[0]
    res.json({
      ...buildUserPayload(user),
      profile_image: user.profile_image,
      created_at: user.created_at
    })
  } catch (error) {
    res.status(500).json({ message: 'Error fetching profile', error: error.message })
  }
}

// Update user profile
export const updateUserProfile = async (req, res) => {
  try {
    const userId = req.user.id
    const { first_name, last_name, phone, profile_image } = req.body
    
    const result = await pool.query(
      `UPDATE users 
       SET first_name = COALESCE($1, first_name),
           last_name = COALESCE($2, last_name),
           phone = COALESCE($3, phone),
           profile_image = COALESCE($4, profile_image),
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $5
       RETURNING user_id, first_name, last_name, email, phone, profile_image`,
      [first_name, last_name, phone, profile_image, userId]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    const user = result.rows[0]
    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user.user_id,
        first_name: user.first_name,
        last_name: user.last_name,
        name: `${user.first_name} ${user.last_name}`,
        email: user.email,
        phone: user.phone,
        profile_image: user.profile_image
      }
    })
  } catch (error) {
    res.status(500).json({ message: 'Error updating profile', error: error.message })
  }
}

// Change password
export const changePassword = async (req, res) => {
  try {
    const userId = req.user.id
    const { current_password, new_password } = req.body
    
    if (!current_password || !new_password) {
      return res.status(400).json({ message: 'Please provide current and new password' })
    }
    
    // Get current user
    const result = await pool.query('SELECT * FROM users WHERE user_id = $1', [userId])
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    const user = result.rows[0]
    
    // Verify current password
    const isMatch = await bcrypt.compare(current_password, user.password_hash)
    
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' })
    }
    
    // Hash new password
    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(new_password, salt)
    
    // Update password
    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2',
      [hashedPassword, userId]
    )
    
    res.json({ message: 'Password changed successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Error changing password', error: error.message })
  }
}

// Forgot password — generate reset token and send email
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body

    if (!email) {
      return res.status(400).json({ message: 'Please provide an email address' })
    }

    // Always return 200 to prevent email enumeration
    const genericMsg = 'If an account with that email exists, a password reset link has been sent.'

    const result = await pool.query('SELECT user_id, first_name, email FROM users WHERE email = $1', [email])

    if (result.rows.length === 0) {
      return res.json({ message: genericMsg })
    }

    const user = result.rows[0]

    // Generate cryptographically secure token
    const rawToken = crypto.randomBytes(32).toString('hex')
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex')
    const expires = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    // Store hashed token in DB (never store raw token)
    await pool.query(
      'UPDATE users SET reset_token = $1, reset_token_expires = $2 WHERE user_id = $3',
      [hashedToken, expires, user.user_id]
    )

    // Send email with the RAW token (user-facing link)
    await sendPasswordResetEmail({
      to: user.email,
      resetToken: rawToken,
      firstName: user.first_name
    })

    res.json({ message: genericMsg })
  } catch (error) {
    console.error('Forgot password error:', error)
    res.status(500).json({ message: 'Error processing password reset request' })
  }
}

// Reset password — validate token and set new password
export const resetPassword = async (req, res) => {
  try {
    const { token, new_password } = req.body

    if (!token || !new_password) {
      return res.status(400).json({ message: 'Token and new password are required' })
    }

    // Hash the incoming token to compare against stored hash
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex')

    const result = await pool.query(
      `SELECT user_id, first_name FROM users 
       WHERE reset_token = $1 AND reset_token_expires > NOW()`,
      [hashedToken]
    )

    if (result.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired reset token' })
    }

    const user = result.rows[0]

    // Hash new password
    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(new_password, salt)

    // Update password and clear reset token (single atomic query)
    await pool.query(
      `UPDATE users 
       SET password_hash = $1, reset_token = NULL, reset_token_expires = NULL, updated_at = CURRENT_TIMESTAMP 
       WHERE user_id = $2`,
      [hashedPassword, user.user_id]
    )

    res.json({ message: 'Password has been reset successfully. You can now log in.' })
  } catch (error) {
    console.error('Reset password error:', error)
    res.status(500).json({ message: 'Error resetting password' })
  }
}
