import pool from '../config/database.js'

// Get user's wishlist with product details
export const getWishlist = async (req, res) => {
  try {
    const userId = req.user.id

    // Get or create wishlist
    let wishlistResult = await pool.query(
      'SELECT * FROM wishlists WHERE user_id = $1',
      [userId]
    )

    if (wishlistResult.rows.length === 0) {
      wishlistResult = await pool.query(
        `INSERT INTO wishlists (user_id, name) VALUES ($1, 'My Wishlist') RETURNING *`,
        [userId]
      )
    }

    const wishlist = wishlistResult.rows[0]

    // Get wishlist items with full product details using PL/SQL functions
    const itemsResult = await pool.query(`
      SELECT 
        wi.wishlist_item_id,
        wi.added_at,
        p.product_id,
        p.name,
        p.description,
        p.base_price,
        p.discount_percentage,
        p.stock_quantity,
        p.brand,
        p.model,
        p.is_active,
        c.name AS category_name,
        calculate_discounted_price(p.base_price, p.discount_percentage) AS final_price,
        get_stock_status(p.stock_quantity) AS stock_status,
        (
          SELECT image_url
          FROM product_images
          WHERE product_id = p.product_id
          ORDER BY is_primary DESC NULLS LAST, display_order ASC, image_id ASC
          LIMIT 1
        ) AS image_url,
        COALESCE(
          (SELECT ROUND(AVG(rating), 1) FROM reviews WHERE product_id = p.product_id),
          0
        ) AS avg_rating,
        (SELECT COUNT(*) FROM reviews WHERE product_id = p.product_id) AS review_count
      FROM wishlist_items wi
      JOIN products p ON wi.product_id = p.product_id
      LEFT JOIN categories c ON p.category_id = c.category_id
      WHERE wi.wishlist_id = $1
      ORDER BY wi.added_at DESC
    `, [wishlist.wishlist_id])

    res.json({
      wishlist_id: wishlist.wishlist_id,
      name: wishlist.name,
      is_public: wishlist.is_public,
      items: itemsResult.rows,
      itemCount: itemsResult.rows.length
    })
  } catch (error) {
    console.error('Error fetching wishlist:', error)
    res.status(500).json({ message: 'Error fetching wishlist', error: error.message })
  }
}

// Get just the product IDs in the wishlist (lightweight, for heart-button state)
export const getWishlistIds = async (req, res) => {
  try {
    const userId = req.user.id

    const result = await pool.query(`
      SELECT wi.product_id
      FROM wishlist_items wi
      JOIN wishlists w ON wi.wishlist_id = w.wishlist_id
      WHERE w.user_id = $1
    `, [userId])

    const productIds = result.rows.map(r => r.product_id)
    res.json({ productIds })
  } catch (error) {
    console.error('Error fetching wishlist IDs:', error)
    res.status(500).json({ message: 'Error fetching wishlist IDs', error: error.message })
  }
}

// Add item to wishlist
export const addToWishlist = async (req, res) => {
  try {
    const userId = req.user.id
    const { product_id } = req.body

    if (!product_id) {
      return res.status(400).json({ message: 'product_id is required' })
    }

    // Validate product exists
    const productCheck = await pool.query(
      'SELECT product_id, name FROM products WHERE product_id = $1',
      [product_id]
    )
    if (productCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' })
    }

    // Get or create wishlist
    let wishlistResult = await pool.query(
      'SELECT wishlist_id FROM wishlists WHERE user_id = $1',
      [userId]
    )
    if (wishlistResult.rows.length === 0) {
      wishlistResult = await pool.query(
        `INSERT INTO wishlists (user_id, name) VALUES ($1, 'My Wishlist') RETURNING wishlist_id`,
        [userId]
      )
    }

    const wishlistId = wishlistResult.rows[0].wishlist_id

    // Insert (UNIQUE constraint prevents duplicates)
    const insertResult = await pool.query(`
      INSERT INTO wishlist_items (wishlist_id, product_id)
      VALUES ($1, $2)
      ON CONFLICT (wishlist_id, product_id) DO NOTHING
      RETURNING wishlist_item_id, product_id, added_at
    `, [wishlistId, product_id])

    if (insertResult.rows.length === 0) {
      return res.status(409).json({ message: 'Product already in wishlist' })
    }

    // Return count for badge update
    const countResult = await pool.query(
      'SELECT COUNT(*) AS count FROM wishlist_items WHERE wishlist_id = $1',
      [wishlistId]
    )

    res.status(201).json({
      message: 'Added to wishlist',
      item: insertResult.rows[0],
      itemCount: parseInt(countResult.rows[0].count)
    })
  } catch (error) {
    console.error('Error adding to wishlist:', error)
    res.status(500).json({ message: 'Error adding to wishlist', error: error.message })
  }
}

// Remove item from wishlist
export const removeFromWishlist = async (req, res) => {
  try {
    const userId = req.user.id
    const { productId } = req.params

    const result = await pool.query(`
      DELETE FROM wishlist_items
      WHERE product_id = $1
        AND wishlist_id = (SELECT wishlist_id FROM wishlists WHERE user_id = $2)
      RETURNING wishlist_item_id
    `, [productId, userId])

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Item not found in wishlist' })
    }

    // Return updated count
    const countResult = await pool.query(`
      SELECT COUNT(*) AS count FROM wishlist_items
      WHERE wishlist_id = (SELECT wishlist_id FROM wishlists WHERE user_id = $1)
    `, [userId])

    res.json({
      message: 'Removed from wishlist',
      itemCount: parseInt(countResult.rows[0].count)
    })
  } catch (error) {
    console.error('Error removing from wishlist:', error)
    res.status(500).json({ message: 'Error removing from wishlist', error: error.message })
  }
}

// Toggle wishlist item (add if not present, remove if present)
export const toggleWishlist = async (req, res) => {
  try {
    const userId = req.user.id
    const { product_id } = req.body

    if (!product_id) {
      return res.status(400).json({ message: 'product_id is required' })
    }

    // Get or create wishlist
    let wishlistResult = await pool.query(
      'SELECT wishlist_id FROM wishlists WHERE user_id = $1',
      [userId]
    )
    if (wishlistResult.rows.length === 0) {
      wishlistResult = await pool.query(
        `INSERT INTO wishlists (user_id, name) VALUES ($1, 'My Wishlist') RETURNING wishlist_id`,
        [userId]
      )
    }

    const wishlistId = wishlistResult.rows[0].wishlist_id

    // Check if item exists
    const existing = await pool.query(
      'SELECT wishlist_item_id FROM wishlist_items WHERE wishlist_id = $1 AND product_id = $2',
      [wishlistId, product_id]
    )

    let action
    if (existing.rows.length > 0) {
      // Remove
      await pool.query(
        'DELETE FROM wishlist_items WHERE wishlist_id = $1 AND product_id = $2',
        [wishlistId, product_id]
      )
      action = 'removed'
    } else {
      // Validate product exists
      const productCheck = await pool.query(
        'SELECT product_id FROM products WHERE product_id = $1',
        [product_id]
      )
      if (productCheck.rows.length === 0) {
        return res.status(404).json({ message: 'Product not found' })
      }
      // Add
      await pool.query(
        'INSERT INTO wishlist_items (wishlist_id, product_id) VALUES ($1, $2)',
        [wishlistId, product_id]
      )
      action = 'added'
    }

    // Return updated count
    const countResult = await pool.query(
      'SELECT COUNT(*) AS count FROM wishlist_items WHERE wishlist_id = $1',
      [wishlistId]
    )

    res.json({
      action,
      message: action === 'added' ? 'Added to wishlist' : 'Removed from wishlist',
      inWishlist: action === 'added',
      itemCount: parseInt(countResult.rows[0].count)
    })
  } catch (error) {
    console.error('Error toggling wishlist:', error)
    res.status(500).json({ message: 'Error toggling wishlist', error: error.message })
  }
}

// Move wishlist item to cart
export const moveToCart = async (req, res) => {
  const client = await pool.connect()
  try {
    const userId = req.user.id
    const productId = parseInt(req.params.productId, 10)

    if (!Number.isFinite(productId) || productId <= 0) {
      return res.status(400).json({ message: 'Invalid product id' })
    }

    await client.query('BEGIN')

    // Verify item is in wishlist
    const wishlistItem = await client.query(`
      SELECT wi.wishlist_item_id, p.product_id, p.stock_quantity
      FROM wishlist_items wi
      JOIN wishlists w ON wi.wishlist_id = w.wishlist_id
      JOIN products p ON wi.product_id = p.product_id
      WHERE w.user_id = $1 AND wi.product_id = $2
    `, [userId, productId])

    if (wishlistItem.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Item not found in wishlist' })
    }

    if (wishlistItem.rows[0].stock_quantity <= 0) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: 'Product is out of stock' })
    }

    // Get or create cart
    let cartResult = await client.query(
      'SELECT cart_id FROM shopping_cart WHERE user_id = $1',
      [userId]
    )
    if (cartResult.rows.length === 0) {
      cartResult = await client.query(
        'INSERT INTO shopping_cart (user_id) VALUES ($1) RETURNING cart_id',
        [userId]
      )
    }
    const cartId = cartResult.rows[0].cart_id

    // Add to cart (or increment quantity if exists)
    await client.query(`
      INSERT INTO cart_items (cart_id, product_id, quantity)
      VALUES ($1, $2, 1)
      ON CONFLICT (cart_id, product_id) DO UPDATE SET quantity = cart_items.quantity + 1
    `, [cartId, productId])

    // Remove from wishlist
    await client.query(`
      DELETE FROM wishlist_items
      WHERE product_id = $1
        AND wishlist_id = (SELECT wishlist_id FROM wishlists WHERE user_id = $2)
    `, [productId, userId])

    const cartCountResult = await client.query(
      'SELECT COUNT(*)::int AS count FROM cart_items WHERE cart_id = $1',
      [cartId]
    )

    const wishlistCountResult = await client.query(`
      SELECT COUNT(*)::int AS count
      FROM wishlist_items
      WHERE wishlist_id = (SELECT wishlist_id FROM wishlists WHERE user_id = $1)
    `, [userId])

    await client.query('COMMIT')

    res.json({
      message: 'Moved to cart successfully',
      cartItemCount: cartCountResult.rows[0]?.count || 0,
      wishlistItemCount: wishlistCountResult.rows[0]?.count || 0
    })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Error moving to cart:', error)
    res.status(500).json({ message: 'Error moving to cart', error: error.message })
  } finally {
    client.release()
  }
}

// Clear entire wishlist
export const clearWishlist = async (req, res) => {
  try {
    const userId = req.user.id

    const result = await pool.query(`
      DELETE FROM wishlist_items
      WHERE wishlist_id = (SELECT wishlist_id FROM wishlists WHERE user_id = $1)
    `, [userId])

    res.json({
      message: 'Wishlist cleared',
      removedCount: result.rowCount
    })
  } catch (error) {
    console.error('Error clearing wishlist:', error)
    res.status(500).json({ message: 'Error clearing wishlist', error: error.message })
  }
}
