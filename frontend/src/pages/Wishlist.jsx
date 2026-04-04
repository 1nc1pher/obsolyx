import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useWishlist } from '../context/WishlistContext'
import { useCart } from '../context/CartContext'
import { wishlistService } from '../services/api'
import { FALLBACK_PRODUCT_IMAGE, getProductImageUrl } from '../utils/image'
import './Wishlist.css'

function Wishlist() {
  const { removeItem, clearAll, refresh } = useWishlist()
  const { addToCart } = useCart()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [showClearConfirm, setShowClearConfirm] = useState(false)

  useEffect(() => {
    fetchWishlist()
  }, [])

  const fetchWishlist = async () => {
    try {
      setLoading(true)
      const response = await wishlistService.getWishlist()
      setItems(response.data.items || [])
    } catch (error) {
      console.error('Error fetching wishlist:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRemove = async (productId) => {
    try {
      setActionLoading(productId)
      await removeItem(productId)
      setItems(prev => prev.filter(item => item.product_id !== productId))
    } catch (error) {
      console.error('Error removing item:', error)
    } finally {
      setActionLoading(null)
    }
  }

  const handleMoveToCart = async (item) => {
    try {
      setActionLoading(`cart-${item.product_id}`)
      const addResult = await addToCart(item, 1)
      if (!addResult?.success) {
        throw new Error('Failed to add item to cart')
      }

      await removeItem(item.product_id)
      setItems(prev => prev.filter((row) => row.product_id !== item.product_id))
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to move to cart')
    } finally {
      setActionLoading(null)
    }
  }

  const handleAddAllToCart = async () => {
    const inStockItems = items.filter(item => item.stock_quantity > 0)
    for (const item of inStockItems) {
      try {
        const addResult = await addToCart(item, 1)
        if (addResult?.success) {
          await removeItem(item.product_id)
        }
      } catch {
        // skip items that fail
      }
    }
    await fetchWishlist()
    await refresh()
  }

  const handleClearAll = async () => {
    try {
      await clearAll()
      setItems([])
      setShowClearConfirm(false)
    } catch (error) {
      console.error('Error clearing wishlist:', error)
    }
  }

  const renderStars = (rating) => {
    const stars = []
    const fullStars = Math.floor(rating || 0)
    for (let i = 0; i < 5; i++) {
      stars.push(
        <span key={i} className={`wl-star ${i < fullStars ? 'filled' : ''}`}>★</span>
      )
    }
    return stars
  }

  if (loading) {
    return (
      <div className="wishlist-page">
        <div className="wishlist-loading">
          <div className="spinner"></div>
          <p>Loading your wishlist...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="wishlist-page">
      <div className="wishlist-header">
        <div className="wishlist-title-section">
          <h1>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
            My Wishlist
          </h1>
          <span className="wishlist-count">{items.length} {items.length === 1 ? 'item' : 'items'}</span>
        </div>
        {items.length > 0 && (
          <div className="wishlist-actions">
            <button className="wl-btn wl-btn-outline" onClick={handleAddAllToCart}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
              </svg>
              Add All to Cart
            </button>
            <button className="wl-btn wl-btn-danger" onClick={() => setShowClearConfirm(true)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
              Clear All
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="wishlist-empty">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
          <h2>Your wishlist is empty</h2>
          <p>Save items you love by clicking the heart icon on any product</p>
          <Link to="/products" className="wl-btn wl-btn-primary">Browse Products</Link>
        </div>
      ) : (
        <div className="wishlist-grid">
          {items.map(item => (
            <div key={item.product_id} className={`wishlist-card${!item.is_active ? ' inactive' : ''}`}>
              <Link to={`/products/${item.product_id}`} className="wl-card-image">
                <img
                  src={getProductImageUrl(item)}
                  alt={item.name}
                  loading="lazy"
                  onError={(e) => { e.currentTarget.src = FALLBACK_PRODUCT_IMAGE }}
                />
                {item.discount_percentage > 0 && (
                  <span className="wl-discount-badge">-{item.discount_percentage}%</span>
                )}
                {item.stock_quantity === 0 && (
                  <span className="wl-oos-badge">Out of Stock</span>
                )}
              </Link>

              <div className="wl-card-info">
                <Link to={`/products/${item.product_id}`} className="wl-card-link">
                  {item.brand && <span className="wl-brand">{item.brand}</span>}
                  <h3 className="wl-product-name">{item.name}</h3>
                </Link>

                {item.category_name && (
                  <span className="wl-category">{item.category_name}</span>
                )}

                <div className="wl-rating">
                  <div className="wl-stars">{renderStars(item.avg_rating)}</div>
                  {item.review_count > 0 && <span className="wl-review-count">({item.review_count})</span>}
                </div>

                <div className="wl-prices">
                  {item.final_price && parseFloat(item.final_price) < parseFloat(item.base_price) ? (
                    <>
                      <span className="wl-price">${parseFloat(item.final_price).toFixed(2)}</span>
                      <span className="wl-price-original">${parseFloat(item.base_price).toFixed(2)}</span>
                    </>
                  ) : (
                    <span className="wl-price">${parseFloat(item.base_price).toFixed(2)}</span>
                  )}
                </div>

                <div className="wl-stock-status">
                  {item.stock_quantity > 0 ? (
                    <span className="wl-in-stock">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
                      In Stock
                    </span>
                  ) : (
                    <span className="wl-out-of-stock">Out of Stock</span>
                  )}
                </div>

                <div className="wl-card-actions">
                  <button
                    className="wl-btn wl-btn-primary wl-btn-sm"
                    onClick={() => handleMoveToCart(item)}
                    disabled={item.stock_quantity === 0 || actionLoading === `cart-${item.product_id}`}
                  >
                    {actionLoading === `cart-${item.product_id}` ? 'Moving...' : (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
                        </svg>
                        Move to Cart
                      </>
                    )}
                  </button>
                  <button
                    className="wl-btn wl-btn-ghost wl-btn-sm"
                    onClick={() => handleRemove(item.product_id)}
                    disabled={actionLoading === item.product_id}
                    title="Remove from Wishlist"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                  </button>
                </div>

                <span className="wl-added-date">
                  Added {new Date(item.added_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Clear confirmation modal */}
      {showClearConfirm && (
        <div className="wl-modal-overlay" onClick={() => setShowClearConfirm(false)}>
          <div className="wl-modal" onClick={e => e.stopPropagation()}>
            <h3>Clear Wishlist?</h3>
            <p>This will remove all {items.length} items from your wishlist. This action cannot be undone.</p>
            <div className="wl-modal-actions">
              <button className="wl-btn wl-btn-outline" onClick={() => setShowClearConfirm(false)}>Cancel</button>
              <button className="wl-btn wl-btn-danger" onClick={handleClearAll}>Clear All</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Wishlist
