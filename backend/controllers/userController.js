import pool from '../config/database.js'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

// Register a new user
export const registerUser = async (req, res) => {
  try {
    const { first_name, last_name, email, password, phone, role_id } = req.body
    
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
    
    // Create user (role_id defaults to 1 (user) unless explicitly set to 2 (admin))
    const result = await pool.query(
      `INSERT INTO users (first_name, last_name, email, password_hash, phone, role_id) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING user_id, first_name, last_name, email, phone, role_id, created_at`,
      [first_name, last_name, email, hashedPassword, phone || null, role_id || 1]
    )
    
    const user = result.rows[0]
    
    // Generate JWT token
    const token = jwt.sign(
      { id: user.user_id, email: user.email, role_id: user.role_id },
      process.env.JWT_SECRET || 'obsolyx_secret_key_2024',
      { expiresIn: '7d' }
    )
    
    res.status(201).json({
      message: 'Registration successful',
      token,
      user: {
        id: user.user_id,
        first_name: user.first_name,
        last_name: user.last_name,
        name: `${user.first_name} ${user.last_name}`,
        email: user.email,
        phone: user.phone,
        role_id: user.role_id,
        is_admin: user.role_id === 2
      }
    })
  } catch (error) {
    console.error('Registration error:', error)
    res.status(500).json({ message: 'Error registering user', error: error.message })
  }
}

// Login user
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body
    
    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' })
    }
    
    // Check if user exists
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email])
    
    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }
    
    const user = result.rows[0]
    
    // Verify password
    const isMatch = await bcrypt.compare(password, user.password_hash)
    
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { id: user.user_id, email: user.email, role_id: user.role_id },
      process.env.JWT_SECRET || 'obsolyx_secret_key_2024',
      { expiresIn: '7d' }
    )
    
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.user_id,
        first_name: user.first_name,
        last_name: user.last_name,
        name: `${user.first_name} ${user.last_name}`,
        email: user.email,
        phone: user.phone,
        role_id: user.role_id,
        is_admin: user.role_id === 2
      }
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
      `SELECT user_id, first_name, last_name, email, phone, profile_image, role_id, created_at
       FROM users WHERE user_id = $1`,
      [userId]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    const user = result.rows[0]
    res.json({
      id: user.user_id,
      first_name: user.first_name,
      last_name: user.last_name,
      name: `${user.first_name} ${user.last_name}`,
      email: user.email,
      phone: user.phone,
      profile_image: user.profile_image,
      role_id: user.role_id,
      is_admin: user.role_id === 2,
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
