import pool from '../config/database.js'
import jwt from 'jsonwebtoken'
import axios from 'axios'

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { id: user.user_id, email: user.email, role_id: user.role_id },
    process.env.JWT_SECRET || 'obsolyx_secret_key_2024',
    { expiresIn: '7d' }
  )
}

// Format user response
const formatUserResponse = (user) => ({
  id: user.user_id,
  first_name: user.first_name,
  last_name: user.last_name,
  name: `${user.first_name} ${user.last_name}`,
  email: user.email,
  phone: user.phone,
  profile_image: user.profile_image,
  role_id: user.role_id,
  is_admin: user.role_id === 2,
  auth_provider: user.auth_provider
})

// Google OAuth - Exchange code for tokens and user info
export const googleAuth = async (req, res) => {
  try {
    const { credential, clientId } = req.body

    if (!credential) {
      return res.status(400).json({ message: 'Google credential is required' })
    }

    // Verify the Google ID token
    const googleTokenInfoUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${credential}`
    
    let googleUser
    try {
      const tokenResponse = await axios.get(googleTokenInfoUrl)
      googleUser = tokenResponse.data
    } catch (error) {
      return res.status(401).json({ message: 'Invalid Google token' })
    }

    const { email, given_name, family_name, picture, sub: googleId } = googleUser

    if (!email) {
      return res.status(400).json({ message: 'Email not provided by Google' })
    }

    // Check if user already exists
    let result = await pool.query('SELECT * FROM users WHERE email = $1', [email])
    let user

    if (result.rows.length > 0) {
      user = result.rows[0]
      
      // Update Google ID if not set
      if (!user.google_id) {
        await pool.query(
          'UPDATE users SET google_id = $1, profile_image = COALESCE(profile_image, $2), updated_at = NOW() WHERE user_id = $3',
          [googleId, picture, user.user_id]
        )
        user.google_id = googleId
        user.profile_image = user.profile_image || picture
      }
    } else {
      // Create new user with Google data
      result = await pool.query(
        `INSERT INTO users (first_name, last_name, email, google_id, profile_image, auth_provider, is_verified) 
         VALUES ($1, $2, $3, $4, $5, 'google', TRUE) 
         RETURNING *`,
        [given_name || 'User', family_name || '', email, googleId, picture]
      )
      user = result.rows[0]
    }

    const token = generateToken(user)

    res.json({
      message: 'Google login successful',
      token,
      user: formatUserResponse(user)
    })
  } catch (error) {
    console.error('Google OAuth error:', error)
    res.status(500).json({ message: 'Error with Google authentication', error: error.message })
  }
}

// Facebook OAuth - Exchange access token for user info
export const facebookAuth = async (req, res) => {
  try {
    const { accessToken, userID } = req.body

    if (!accessToken || !userID) {
      return res.status(400).json({ message: 'Facebook access token and user ID are required' })
    }

    // Verify token and get user info from Facebook
    const facebookApiUrl = `https://graph.facebook.com/v18.0/me?fields=id,name,email,first_name,last_name,picture.type(large)&access_token=${accessToken}`
    
    let facebookUser
    try {
      const fbResponse = await axios.get(facebookApiUrl)
      facebookUser = fbResponse.data
    } catch (error) {
      return res.status(401).json({ message: 'Invalid Facebook token' })
    }

    // Verify the userID matches
    if (facebookUser.id !== userID) {
      return res.status(401).json({ message: 'Facebook user ID mismatch' })
    }

    const { email, first_name, last_name, picture, id: facebookId } = facebookUser
    const profilePicture = picture?.data?.url

    // Facebook might not provide email in some cases
    if (!email) {
      return res.status(400).json({ 
        message: 'Email is required. Please allow email access in Facebook or use a different login method.' 
      })
    }

    // Check if user already exists
    let result = await pool.query('SELECT * FROM users WHERE email = $1', [email])
    let user

    if (result.rows.length > 0) {
      user = result.rows[0]
      
      // Update Facebook ID if not set
      if (!user.facebook_id) {
        await pool.query(
          'UPDATE users SET facebook_id = $1, profile_image = COALESCE(profile_image, $2), updated_at = NOW() WHERE user_id = $3',
          [facebookId, profilePicture, user.user_id]
        )
        user.facebook_id = facebookId
        user.profile_image = user.profile_image || profilePicture
      }
    } else {
      // Create new user with Facebook data
      result = await pool.query(
        `INSERT INTO users (first_name, last_name, email, facebook_id, profile_image, auth_provider, is_verified) 
         VALUES ($1, $2, $3, $4, $5, 'facebook', TRUE) 
         RETURNING *`,
        [first_name || 'User', last_name || '', email, facebookId, profilePicture]
      )
      user = result.rows[0]
    }

    const token = generateToken(user)

    res.json({
      message: 'Facebook login successful',
      token,
      user: formatUserResponse(user)
    })
  } catch (error) {
    console.error('Facebook OAuth error:', error)
    res.status(500).json({ message: 'Error with Facebook authentication', error: error.message })
  }
}
