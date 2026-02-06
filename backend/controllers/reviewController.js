import pool from '../config/database.js'

// Get reviews for a product
export const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params
    
    const result = await pool.query(`
      SELECT r.*, u.name as user_name
      FROM reviews r
      LEFT JOIN users u ON r.user_id = u.user_id
      WHERE r.product_id = $1
      ORDER BY r.created_at DESC
    `, [productId])
    
    // Calculate average rating
    const avgResult = await pool.query(`
      SELECT AVG(rating)::numeric(2,1) as avg_rating, COUNT(*) as total_reviews
      FROM reviews WHERE product_id = $1
    `, [productId])
    
    res.json({
      reviews: result.rows,
      avgRating: avgResult.rows[0].avg_rating || 0,
      totalReviews: parseInt(avgResult.rows[0].total_reviews) || 0
    })
  } catch (error) {
    res.status(500).json({ message: 'Error fetching reviews', error: error.message })
  }
}

// Create a review
export const createReview = async (req, res) => {
  try {
    const { product_id, user_id, rating, comment } = req.body
    
    // Check if user already reviewed this product
    const existing = await pool.query(
      'SELECT * FROM reviews WHERE product_id = $1 AND user_id = $2',
      [product_id, user_id]
    )
    
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'You have already reviewed this product' })
    }
    
    const result = await pool.query(
      `INSERT INTO reviews (product_id, user_id, rating, comment) 
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [product_id, user_id, rating, comment]
    )
    
    res.status(201).json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error creating review', error: error.message })
  }
}

// Update a review
export const updateReview = async (req, res) => {
  try {
    const { reviewId } = req.params
    const { rating, comment } = req.body
    
    const result = await pool.query(
      `UPDATE reviews SET rating = $1, comment = $2, review_date = CURRENT_TIMESTAMP
       WHERE review_id = $3 RETURNING *`,
      [rating, comment, reviewId]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Review not found' })
    }
    
    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error updating review', error: error.message })
  }
}

// Delete a review
export const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params
    
    const result = await pool.query(
      'DELETE FROM reviews WHERE review_id = $1 RETURNING *',
      [reviewId]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Review not found' })
    }
    
    res.json({ message: 'Review deleted successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Error deleting review', error: error.message })
  }
}
