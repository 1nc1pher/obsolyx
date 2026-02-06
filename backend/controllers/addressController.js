import pool from '../config/database.js'

// Get user addresses
export const getUserAddresses = async (req, res) => {
  try {
    const { userId } = req.params
    
    const result = await pool.query(
      'SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC',
      [userId]
    )
    
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching addresses', error: error.message })
  }
}

// Add address
export const addAddress = async (req, res) => {
  try {
    const { userId } = req.params
    const { address_type, full_name, phone, street_address, city, state, postal_code, country, is_default } = req.body
    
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
}

// Update address
export const updateAddress = async (req, res) => {
  try {
    const { addressId } = req.params
    const { address_type, full_name, phone, street_address, city, state, postal_code, country, is_default } = req.body
    
    // Get the address to find user_id
    const addressResult = await pool.query(
      'SELECT user_id FROM addresses WHERE address_id = $1',
      [addressId]
    )
    
    if (addressResult.rows.length === 0) {
      return res.status(404).json({ message: 'Address not found' })
    }
    
    // If setting as default, unset other defaults
    if (is_default) {
      await pool.query(
        'UPDATE addresses SET is_default = false WHERE user_id = $1',
        [addressResult.rows[0].user_id]
      )
    }
    
    const result = await pool.query(
      `UPDATE addresses 
       SET address_type = COALESCE($1, address_type),
           full_name = COALESCE($2, full_name),
           phone = COALESCE($3, phone),
           street_address = COALESCE($4, street_address),
           city = COALESCE($5, city),
           state = COALESCE($6, state),
           postal_code = COALESCE($7, postal_code),
           country = COALESCE($8, country),
           is_default = COALESCE($9, is_default)
       WHERE address_id = $10 RETURNING *`,
      [address_type, full_name, phone, street_address, city, state, postal_code, country, is_default, addressId]
    )
    
    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error updating address', error: error.message })
  }
}

// Delete address
export const deleteAddress = async (req, res) => {
  try {
    const { addressId } = req.params
    
    const result = await pool.query(
      'DELETE FROM addresses WHERE address_id = $1 RETURNING *',
      [addressId]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Address not found' })
    }
    
    res.json({ message: 'Address deleted successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Error deleting address', error: error.message })
  }
}
