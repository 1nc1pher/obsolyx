import pool from '../config/database.js'

// Get all coupons (admin only)
export const getAllCoupons = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT * FROM coupons 
      ORDER BY created_at DESC
    `)
    res.json(result.rows)
  } catch (error) {
    res.status(500).json({ message: 'Error fetching coupons', error: error.message })
  }
}

// Validate and apply coupon
export const validateCoupon = async (req, res) => {
  try {
    const { code, orderAmount } = req.body
    
    if (!code || !orderAmount) {
      return res.status(400).json({ message: 'Coupon code and order amount are required' })
    }
    
    const result = await pool.query(`
      SELECT * FROM coupons 
      WHERE code = $1 AND is_active = true
    `, [code.toUpperCase()])
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Invalid coupon code' })
    }
    
    const coupon = result.rows[0]
    
    // Check if coupon is still valid
    const now = new Date()
    if (coupon.start_date && new Date(coupon.start_date) > now) {
      return res.status(400).json({ message: 'Coupon is not yet active' })
    }
    
    if (coupon.end_date && new Date(coupon.end_date) < now) {
      return res.status(400).json({ message: 'Coupon has expired' })
    }
    
    // Check minimum order amount
    if (orderAmount < parseFloat(coupon.minimum_order_amount)) {
      return res.status(400).json({ 
        message: `Minimum order amount of $${coupon.minimum_order_amount} required` 
      })
    }
    
    // Check usage limit
    if (coupon.max_uses && coupon.used_count >= coupon.max_uses) {
      return res.status(400).json({ message: 'Coupon usage limit reached' })
    }
    
    // Calculate discount
    let discountAmount = 0
    if (coupon.discount_type === 'percentage') {
      discountAmount = (orderAmount * parseFloat(coupon.discount_value)) / 100
    } else if (coupon.discount_type === 'fixed') {
      discountAmount = parseFloat(coupon.discount_value)
    }
    
    res.json({
      valid: true,
      coupon: {
        code: coupon.code,
        description: coupon.description,
        discount_type: coupon.discount_type,
        discount_value: coupon.discount_value
      },
      discountAmount: parseFloat(discountAmount.toFixed(2))
    })
  } catch (error) {
    res.status(500).json({ message: 'Error validating coupon', error: error.message })
  }
}

// Create coupon (admin only)
export const createCoupon = async (req, res) => {
  try {
    const { 
      code, 
      description, 
      discount_type, 
      discount_value, 
      minimum_order_amount = 0,
      max_uses = null,
      start_date = null,
      end_date = null,
      is_active = true
    } = req.body
    
    if (!code || !discount_type || !discount_value) {
      return res.status(400).json({ message: 'Code, discount type, and value are required' })
    }
    
    const result = await pool.query(
      `INSERT INTO coupons (code, description, discount_type, discount_value, minimum_order_amount, max_uses, start_date, end_date, is_active) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [code.toUpperCase(), description, discount_type, discount_value, minimum_order_amount, max_uses, start_date, end_date, is_active]
    )
    
    res.status(201).json(result.rows[0])
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ message: 'Coupon code already exists' })
    }
    res.status(500).json({ message: 'Error creating coupon', error: error.message })
  }
}

// Update coupon (admin only)
export const updateCoupon = async (req, res) => {
  try {
    const { id } = req.params
    const { 
      code, 
      description, 
      discount_type, 
      discount_value, 
      minimum_order_amount,
      max_uses,
      start_date,
      end_date,
      is_active
    } = req.body
    
    const result = await pool.query(
      `UPDATE coupons 
       SET code = $1, description = $2, discount_type = $3, discount_value = $4, 
           minimum_order_amount = $5, max_uses = $6, start_date = $7, end_date = $8, is_active = $9
       WHERE coupon_id = $10 RETURNING *`,
      [code.toUpperCase(), description, discount_type, discount_value, minimum_order_amount, max_uses, start_date, end_date, is_active, id]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Coupon not found' })
    }
    
    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error updating coupon', error: error.message })
  }
}

// Delete coupon (admin only)
export const deleteCoupon = async (req, res) => {
  try {
    const { id } = req.params
    const result = await pool.query('DELETE FROM coupons WHERE coupon_id = $1 RETURNING *', [id])
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Coupon not found' })
    }
    
    res.json({ message: 'Coupon deleted successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Error deleting coupon', error: error.message })
  }
}

// Increment coupon usage
export const incrementCouponUsage = async (code) => {
  try {
    await pool.query(
      'UPDATE coupons SET used_count = used_count + 1 WHERE code = $1',
      [code.toUpperCase()]
    )
  } catch (error) {
    console.error('Error incrementing coupon usage:', error)
  }
}
