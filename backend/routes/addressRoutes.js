import express from 'express'
import {
  getUserAddresses,
  addAddress,
  updateAddress,
  deleteAddress
} from '../controllers/addressController.js'
import { authMiddleware } from '../middleware/authMiddleware.js'

const router = express.Router()

// Get all addresses for authenticated user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id
    const pool = (await import('../config/database.js')).default
    const result = await pool.query(
      'SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC',
      [userId]
    )
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching addresses', error: error.message })
  }
})

// Add address for authenticated user
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id
    const { address_type, full_name, phone, street_address, city, state, postal_code, country, is_default } = req.body
    
    const pool = (await import('../config/database.js')).default
    
    // Validate required fields
    if (!full_name || !street_address || !city || !state || !postal_code) {
      return res.status(400).json({ message: 'Missing required address fields' })
    }
    
    // If this is set as default, unset other defaults
    if (is_default) {
      await pool.query(
        'UPDATE addresses SET is_default = false WHERE user_id = $1',
        [userId]
      )
    }
    
    const result = await pool.query(
      `INSERT INTO addresses (user_id, address_type, full_name, phone, street_address, city, state, postal_code, country, is_default) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [userId, address_type || 'shipping', full_name, phone, street_address, city, state, postal_code, country || 'United States', is_default || false]
    )
    
    res.status(201).json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error adding address', error: error.message })
  }
})

router.get('/user/:userId', getUserAddresses)
router.post('/user/:userId', addAddress)
router.put('/:addressId', updateAddress)
router.delete('/:addressId', deleteAddress)

export default router
