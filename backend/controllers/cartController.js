import pool from '../config/database.js'

// Get cart for user
export const getCart = async (req, res) => {
  try {
    const { userId } = req.params
    
    // Get or create cart
    let cartResult = await pool.query(
      'SELECT * FROM shopping_cart WHERE user_id = $1',
      [userId]
    )
    
    if (cartResult.rows.length === 0) {
      cartResult = await pool.query(
        'INSERT INTO shopping_cart (user_id) VALUES ($1) RETURNING *',
        [userId]
      )
    }
    
    const cart = cartResult.rows[0]
    
    // Get cart items with product details
    const itemsResult = await pool.query(`
      SELECT ci.*, p.name, p.base_price, p.brand, p.stock_quantity,
             (SELECT image_url FROM product_images WHERE product_id = p.product_id AND is_primary = true LIMIT 1) as image_url
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.product_id
      WHERE ci.cart_id = $1
      ORDER BY ci.added_at DESC
    `, [cart.cart_id])
    
    const items = itemsResult.rows
    const totalAmount = items.reduce((sum, item) => sum + (item.base_price * item.quantity), 0)
    
    res.json({
      ...cart,
      items,
      totalAmount,
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0)
    })
  } catch (error) {
    res.status(500).json({ message: 'Error fetching cart', error: error.message })
  }
}

// Add item to cart
export const addToCart = async (req, res) => {
  try {
    const { userId } = req.params
    const { product_id, quantity = 1 } = req.body
    
    console.log('=== Add to Cart Request ===')
    console.log('User ID:', userId, 'Type:', typeof userId)
    console.log('Product ID:', product_id, 'Type:', typeof product_id)
    console.log('Quantity:', quantity, 'Type:', typeof quantity)
    console.log('Request body:', req.body)
    
    // Convert product_id to integer if it's a string
    const productIdInt = typeof product_id === 'string' ? parseInt(product_id) : product_id
    console.log('Product ID (converted):', productIdInt, 'Type:', typeof productIdInt)
    
    // Validate product exists
    const productCheck = await pool.query(
      'SELECT product_id, name FROM products WHERE product_id = $1',
      [productIdInt]
    )
    
    console.log('Product check result:', productCheck.rows)
    
    if (productCheck.rows.length === 0) {
      console.log('❌ Product not found!')
      return res.status(404).json({ message: 'Product not found' })
    }
    
    console.log('✅ Product found:', productCheck.rows[0].name)
    
    // Get or create cart
    let cartResult = await pool.query(
      'SELECT * FROM shopping_cart WHERE user_id = $1',
      [userId]
    )
    
    if (cartResult.rows.length === 0) {
      console.log('Creating new cart for user:', userId)
      cartResult = await pool.query(
        'INSERT INTO shopping_cart (user_id) VALUES ($1) RETURNING *',
        [userId]
      )
    }
    
    const cart_id = cartResult.rows[0].cart_id
    console.log('Cart ID:', cart_id)
    
    // Check if item already exists
    const existingItem = await pool.query(
      'SELECT * FROM cart_items WHERE cart_id = $1 AND product_id = $2',
      [cart_id, productIdInt]
    )
    
    let result
    if (existingItem.rows.length > 0) {
      console.log('Product already in cart, updating quantity')
      // Update quantity
      result = await pool.query(
        `UPDATE cart_items SET quantity = quantity + $1, added_at = CURRENT_TIMESTAMP
         WHERE cart_id = $2 AND product_id = $3 RETURNING *`,
        [quantity, cart_id, productIdInt]
      )
    } else {
      console.log('Adding new product to cart')
      // Insert new item
      result = await pool.query(
        `INSERT INTO cart_items (cart_id, product_id, quantity) 
         VALUES ($1, $2, $3) RETURNING *`,
        [cart_id, productIdInt, quantity]
      )
    }
    
    // Update cart timestamp
    await pool.query(
      'UPDATE shopping_cart SET updated_at = CURRENT_TIMESTAMP WHERE cart_id = $1',
      [cart_id]
    )
    
    console.log('✅ Successfully added to cart:', result.rows[0])
    res.status(201).json(result.rows[0])
  } catch (error) {
    console.error('❌ Error adding to cart:', error.message)
    res.status(500).json({ message: 'Error adding to cart', error: error.message })
  }
}

// Update cart item quantity
export const updateCartItem = async (req, res) => {
  try {
    const { cartItemId } = req.params
    const { quantity } = req.body
    
    if (quantity <= 0) {
      // Remove item if quantity is 0 or less
      await pool.query('DELETE FROM cart_items WHERE cart_item_id = $1', [cartItemId])
      return res.json({ message: 'Item removed from cart' })
    }
    
    const result = await pool.query(
      'UPDATE cart_items SET quantity = $1 WHERE cart_item_id = $2 RETURNING *',
      [quantity, cartItemId]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Cart item not found' })
    }
    
    res.json(result.rows[0])
  } catch (error) {
    res.status(500).json({ message: 'Error updating cart item', error: error.message })
  }
}

// Remove item from cart
export const removeFromCart = async (req, res) => {
  try {
    const { cartItemId } = req.params
    
    const result = await pool.query(
      'DELETE FROM cart_items WHERE cart_item_id = $1 RETURNING *',
      [cartItemId]
    )
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Cart item not found' })
    }
    
    res.json({ message: 'Item removed from cart' })
  } catch (error) {
    res.status(500).json({ message: 'Error removing from cart', error: error.message })
  }
}

// Clear cart
export const clearCart = async (req, res) => {
  try {
    const { userId } = req.params
    
    const cartResult = await pool.query(
      'SELECT cart_id FROM shopping_cart WHERE user_id = $1',
      [userId]
    )
    
    if (cartResult.rows.length > 0) {
      await pool.query(
        'DELETE FROM cart_items WHERE cart_id = $1',
        [cartResult.rows[0].cart_id]
      )
    }
    
    res.json({ message: 'Cart cleared successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Error clearing cart', error: error.message })
  }
}
