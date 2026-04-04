import pool from '../config/database.js'

const getAuthUserId = (req) => Number(req?.user?.id || req?.user?.user_id || 0)

let reviewSchemaCapabilitiesPromise = null

const getReviewSchemaCapabilities = async () => {
  if (!reviewSchemaCapabilitiesPromise) {
    reviewSchemaCapabilitiesPromise = (async () => {
      const [orderItemColumn, reviewImagesTable] = await Promise.all([
        pool.query(`
          SELECT 1
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'reviews'
            AND column_name = 'order_item_id'
          LIMIT 1
        `),
        pool.query(`
          SELECT to_regclass('public.review_images') AS table_name
        `)
      ])

      return {
        hasOrderItemId: orderItemColumn.rows.length > 0,
        hasReviewImages: Boolean(reviewImagesTable.rows[0]?.table_name)
      }
    })().catch((error) => {
      reviewSchemaCapabilitiesPromise = null
      throw error
    })
  }

  return reviewSchemaCapabilitiesPromise
}

// ═══════════════════════════════════════════════════════════════════════════════
// GET /api/reviews/product/:productId — Get all reviews for a product
//
// Returns reviews with user info, images, verified purchase badge, and
// aggregate stats (avg rating, per-star counts).
//
// SQL showcase: LEFT JOINs, json_agg for images, FILTER(WHERE) for star
//               breakdown, COALESCE, window function for overall stats
// ═══════════════════════════════════════════════════════════════════════════════
export const getProductReviews = async (req, res) => {
  try {
    const schema = await getReviewSchemaCapabilities()
    const { productId } = req.params
    const page = Math.max(1, parseInt(req.query.page) || 1)
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10))
    const sort = req.query.sort || 'newest'
    const ratingFilter = req.query.rating ? parseInt(req.query.rating) : null
    const verifiedOnly = req.query.verified === 'true'
    const offset = (page - 1) * limit

    const sortMap = {
      newest:  'r.created_at DESC',
      oldest:  'r.created_at ASC',
      highest: 'r.rating DESC, r.created_at DESC',
      lowest:  'r.rating ASC, r.created_at DESC',
      helpful: 'r.helpful_count DESC, r.created_at DESC'
    }
    const orderClause = sortMap[sort] || sortMap.newest

    // Build dynamic WHERE clause for filters
    const conditions = ['r.product_id = $1']
    const params = [productId]
    if (ratingFilter && ratingFilter >= 1 && ratingFilter <= 5) {
      params.push(ratingFilter)
      conditions.push(`r.rating = $${params.length}`)
    }
    if (verifiedOnly) {
      conditions.push('r.is_verified_purchase = TRUE')
    }
    const whereClause = conditions.join(' AND ')
    const limitParam = params.length + 1
    const offsetParam = params.length + 2
    params.push(limit, offset)

    // Reviews with images + user name + pagination
    const imagesProjection = schema.hasReviewImages
      ? `COALESCE(
          (SELECT json_agg(
            json_build_object(
              'image_id', ri.image_id,
              'image_url', ri.image_url,
              'sort_order', ri.sort_order
            ) ORDER BY ri.sort_order
          )
          FROM review_images ri
          WHERE ri.review_id = r.review_id
          ), '[]'::json
        ) AS images`
      : `'[]'::json AS images`

    const reviewsResult = await pool.query(`
      SELECT
        r.review_id,
        r.product_id,
        r.user_id,
        r.rating,
        r.title,
        r.comment,
        r.is_verified_purchase,
        r.helpful_count,
        r.created_at,
        r.updated_at,
        u.first_name || ' ' || LEFT(u.last_name, 1) || '.' AS user_name,
        u.first_name,
        ${imagesProjection},
        COUNT(*) OVER() AS total_count
      FROM reviews r
      LEFT JOIN users u ON r.user_id = u.user_id
      WHERE ${whereClause}
      ORDER BY ${orderClause}
      LIMIT $${limitParam} OFFSET $${offsetParam}
    `, params)

    // Aggregate stats
    const statsResult = await pool.query(`
      SELECT
        COALESCE(AVG(rating)::numeric(2,1), 0) AS avg_rating,
        COUNT(*)::int AS total_reviews,
        COUNT(*) FILTER (WHERE rating = 5)::int AS five_star,
        COUNT(*) FILTER (WHERE rating = 4)::int AS four_star,
        COUNT(*) FILTER (WHERE rating = 3)::int AS three_star,
        COUNT(*) FILTER (WHERE rating = 2)::int AS two_star,
        COUNT(*) FILTER (WHERE rating = 1)::int AS one_star,
        COUNT(*) FILTER (WHERE is_verified_purchase = TRUE)::int AS verified_count
      FROM reviews
      WHERE product_id = $1
    `, [productId])

    const total = parseInt(reviewsResult.rows[0]?.total_count || 0)
    const stats = statsResult.rows[0]

    res.json({
      reviews: reviewsResult.rows.map(({ total_count, ...r }) => r),
      stats: {
        avg_rating: parseFloat(stats.avg_rating),
        total_reviews: stats.total_reviews,
        verified_count: stats.verified_count,
        distribution: {
          5: stats.five_star,
          4: stats.four_star,
          3: stats.three_star,
          2: stats.two_star,
          1: stats.one_star
        }
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('getProductReviews error:', error)
    res.status(500).json({ message: 'Error fetching reviews', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// GET /api/reviews/my-reviews — Get all reviews by the authenticated user
//
// Used in the Dashboard "My Reviews" tab. Joins product info so the user
// can see which product each review belongs to.
// ═══════════════════════════════════════════════════════════════════════════════
export const getMyReviews = async (req, res) => {
  try {
    const schema = await getReviewSchemaCapabilities()
    const userId = getAuthUserId(req)

    const imagesProjection = schema.hasReviewImages
      ? `COALESCE(
          (SELECT json_agg(
            json_build_object('image_id', ri.image_id, 'image_url', ri.image_url)
            ORDER BY ri.sort_order
          ) FROM review_images ri WHERE ri.review_id = r.review_id
          ), '[]'::json
        ) AS images`
      : `'[]'::json AS images`

    const result = await pool.query(`
      SELECT
        r.*,
        p.name AS product_name,
        p.brand AS product_brand,
        p.base_price,
        p.discount_percentage,
        c.name AS category_name,
        COALESCE(
          (SELECT image_url FROM product_images WHERE product_id = p.product_id
           ORDER BY is_primary DESC NULLS LAST LIMIT 1),
          NULL
        ) AS product_image,
        ${imagesProjection}
      FROM reviews r
      JOIN products p ON r.product_id = p.product_id
      LEFT JOIN categories c ON p.category_id = c.category_id
      WHERE r.user_id = $1
      ORDER BY r.created_at DESC
    `, [userId])

    res.json(result.rows)
  } catch (error) {
    console.error('getMyReviews error:', error)
    res.status(500).json({ message: 'Error fetching your reviews', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// GET /api/reviews/eligible — Get products the user can review
//
// Returns purchased products that haven't been reviewed yet.
// Only delivered/completed orders qualify.
// ═══════════════════════════════════════════════════════════════════════════════
export const getEligibleProducts = async (req, res) => {
  try {
    const userId = getAuthUserId(req)

    const result = await pool.query(`
      SELECT DISTINCT ON (oi.product_id)
        oi.product_id,
        p.name AS product_name,
        p.brand,
        p.base_price,
        (SELECT image_url FROM product_images WHERE product_id = p.product_id
         ORDER BY is_primary DESC NULLS LAST, image_id LIMIT 1
        ) AS product_image,
        oi.order_item_id,
        o.order_id,
        o.created_at AS order_date
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.order_id
      JOIN products p ON oi.product_id = p.product_id
      WHERE o.user_id = $1
        AND o.order_status IN ('delivered', 'completed')
        AND NOT EXISTS (
          SELECT 1 FROM reviews r
          WHERE r.user_id = $1 AND r.product_id = oi.product_id
        )
      ORDER BY oi.product_id, o.created_at DESC
    `, [userId])

    res.json(result.rows)
  } catch (error) {
    console.error('getEligibleProducts error:', error)
    res.status(500).json({ message: 'Error fetching eligible products', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// POST /api/reviews — Create a review (purchase-verified)
//
// Authorization: User must be logged in AND must have purchased the product.
// Accepts multipart/form-data with optional image files.
//
// SQL showcase: EXISTS subquery for purchase verification, INSERT…RETURNING,
//               transaction for review + images atomicity
// ═══════════════════════════════════════════════════════════════════════════════
export const createReview = async (req, res) => {
  const client = await pool.connect()
  try {
    const schema = await getReviewSchemaCapabilities()
    const userId = getAuthUserId(req)
    const { product_id, rating, title, comment } = req.body

    if (!product_id || !rating) {
      return res.status(400).json({ message: 'product_id and rating are required' })
    }

    const ratingNum = parseInt(rating)
    if (ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' })
    }

    // Check if user already reviewed this product
    const existing = await client.query(
      'SELECT review_id FROM reviews WHERE user_id = $1 AND product_id = $2',
      [userId, product_id]
    )
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: 'You have already reviewed this product' })
    }

    // Verify purchase — user must have bought & received this product
    const purchaseCheck = await client.query(`
      SELECT oi.order_item_id
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.order_id
      WHERE o.user_id = $1
        AND oi.product_id = $2
        AND o.order_status IN ('delivered', 'completed')
      ORDER BY o.created_at DESC
      LIMIT 1
    `, [userId, product_id])

    if (purchaseCheck.rows.length === 0) {
      return res.status(403).json({
        message: 'You can only review products you have purchased'
      })
    }

    const orderItemId = purchaseCheck.rows[0].order_item_id

    await client.query('BEGIN')

    const reviewInsertSql = schema.hasOrderItemId
      ? `
        INSERT INTO reviews (product_id, user_id, rating, title, comment, is_verified_purchase, order_item_id)
        VALUES ($1, $2, $3, $4, $5, TRUE, $6)
        RETURNING *
      `
      : `
        INSERT INTO reviews (product_id, user_id, rating, title, comment, is_verified_purchase)
        VALUES ($1, $2, $3, $4, $5, TRUE)
        RETURNING *
      `

    const reviewInsertParams = schema.hasOrderItemId
      ? [product_id, userId, ratingNum, title || null, comment || null, orderItemId]
      : [product_id, userId, ratingNum, title || null, comment || null]

    const reviewResult = await client.query(reviewInsertSql, reviewInsertParams)

    const review = reviewResult.rows[0]

    // Insert images if any were uploaded (from multer)
    const images = []
    if (schema.hasReviewImages && req.files && req.files.length > 0) {
      for (let i = 0; i < req.files.length; i++) {
        const imageUrl = `/uploads/reviews/${req.files[i].filename}`
        const imgResult = await client.query(`
          INSERT INTO review_images (review_id, image_url, sort_order)
          VALUES ($1, $2, $3) RETURNING *
        `, [review.review_id, imageUrl, i])
        images.push(imgResult.rows[0])
      }
    }

    await client.query('COMMIT')

    res.status(201).json({
      ...review,
      images,
      message: 'Review submitted successfully'
    })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('createReview error:', error)

    if (error.code === '23505') {
      return res.status(409).json({ message: 'You have already reviewed this product' })
    }
    res.status(500).json({ message: 'Error creating review', error: error.message })
  } finally {
    client.release()
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// PUT /api/reviews/:reviewId — Update own review
//
// Users can only update their own reviews. Supports updating text, rating,
// and adding/removing images.
// ═══════════════════════════════════════════════════════════════════════════════
export const updateReview = async (req, res) => {
  const client = await pool.connect()
  try {
    const schema = await getReviewSchemaCapabilities()
    const { reviewId } = req.params
    const userId = getAuthUserId(req)
    const { rating, title, comment, remove_images } = req.body

    // Verify ownership
    const existing = await client.query(
      'SELECT * FROM reviews WHERE review_id = $1 AND user_id = $2',
      [reviewId, userId]
    )
    if (existing.rows.length === 0) {
      return res.status(404).json({ message: 'Review not found or not yours to edit' })
    }

    const ratingNum = rating ? parseInt(rating) : existing.rows[0].rating
    if (ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' })
    }

    await client.query('BEGIN')

    const updateResult = await client.query(`
      UPDATE reviews
      SET rating = $1, title = $2, comment = $3, updated_at = CURRENT_TIMESTAMP
      WHERE review_id = $4 AND user_id = $5
      RETURNING *
    `, [ratingNum, title ?? existing.rows[0].title, comment ?? existing.rows[0].comment, reviewId, userId])

    // Remove specified images
    if (schema.hasReviewImages && remove_images) {
      const idsToRemove = typeof remove_images === 'string' ? JSON.parse(remove_images) : remove_images
      if (Array.isArray(idsToRemove) && idsToRemove.length > 0) {
        await client.query(
          'DELETE FROM review_images WHERE image_id = ANY($1::int[]) AND review_id = $2',
          [idsToRemove, reviewId]
        )
      }
    }

    // Add new images if uploaded
    if (schema.hasReviewImages && req.files && req.files.length > 0) {
      const maxOrder = await client.query(
        'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM review_images WHERE review_id = $1',
        [reviewId]
      )
      let sortOrder = maxOrder.rows[0].next

      for (const file of req.files) {
        const imageUrl = `/uploads/reviews/${file.filename}`
        await client.query(
          'INSERT INTO review_images (review_id, image_url, sort_order) VALUES ($1, $2, $3)',
          [reviewId, imageUrl, sortOrder++]
        )
      }
    }

    await client.query('COMMIT')

    // Fetch all current images
    const allImages = schema.hasReviewImages
      ? await pool.query(
          'SELECT * FROM review_images WHERE review_id = $1 ORDER BY sort_order',
          [reviewId]
        )
      : { rows: [] }

    res.json({
      ...updateResult.rows[0],
      images: allImages.rows,
      message: 'Review updated successfully'
    })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('updateReview error:', error)
    res.status(500).json({ message: 'Error updating review', error: error.message })
  } finally {
    client.release()
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// DELETE /api/reviews/:reviewId — Delete own review (or admin can delete any)
// ═══════════════════════════════════════════════════════════════════════════════
export const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params
    const userId = getAuthUserId(req)
    const isAdmin = req.user.role_id === 2

    const condition = isAdmin
      ? 'WHERE review_id = $1'
      : 'WHERE review_id = $1 AND user_id = $2'
    const params = isAdmin ? [reviewId] : [reviewId, userId]

    const result = await pool.query(
      `DELETE FROM reviews ${condition} RETURNING *`,
      params
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Review not found or not yours to delete' })
    }

    res.json({ message: 'Review deleted successfully' })
  } catch (error) {
    console.error('deleteReview error:', error)
    res.status(500).json({ message: 'Error deleting review', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// POST /api/reviews/:reviewId/helpful — Mark a review as helpful
// ═══════════════════════════════════════════════════════════════════════════════
export const markHelpful = async (req, res) => {
  try {
    const { reviewId } = req.params

    const result = await pool.query(`
      UPDATE reviews SET helpful_count = helpful_count + 1
      WHERE review_id = $1 RETURNING review_id, helpful_count
    `, [reviewId])

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Review not found' })
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error('markHelpful error:', error)
    res.status(500).json({ message: 'Error marking review as helpful', error: error.message })
  }
}
