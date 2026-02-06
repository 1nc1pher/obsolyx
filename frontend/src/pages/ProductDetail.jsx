import { useState, useEffect, useContext } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { CartContext } from '../context/CartContext'
import { AuthContext } from '../context/AuthContext'
import api from '../services/api'
import './ProductDetail.css'

function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addToCart } = useContext(CartContext)
  const { user } = useContext(AuthContext)
  
  const [product, setProduct] = useState(null)
  const [reviews, setReviews] = useState([])
  const [specifications, setSpecifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [activeTab, setActiveTab] = useState('description')
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' })
  const [submitting, setSubmitting] = useState(false)

  // Get category-specific placeholder image
  const getPlaceholderImage = () => {
    const category = (product?.category_name || product?.name || '').toLowerCase()
    
    // Use Unsplash API for real product images
    if (category.includes('processor') || category.includes('cpu') || product?.name?.includes('Ryzen') || product?.name?.includes('Intel') || product?.name?.includes('Core')) {
      return 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=500&h=500&fit=crop'
    }
    if (category.includes('graphic') || category.includes('gpu') || product?.name?.includes('RTX') || product?.name?.includes('GeForce')) {
      return 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=500&h=500&fit=crop'
    }
    if (category.includes('memory') || category.includes('ram') || product?.name?.includes('DDR') || product?.name?.includes('Vengeance')) {
      return 'https://images.unsplash.com/photo-1562976540-1502c2145186?w=500&h=500&fit=crop'
    }
    if (category.includes('storage') || category.includes('ssd') || product?.name?.includes('SSD') || product?.name?.includes('Samsung')) {
      return 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=500&h=500&fit=crop'
    }
    if (category.includes('motherboard')) {
      return 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=500&h=500&fit=crop'
    }
    if (category.includes('power') || category.includes('psu')) {
      return 'https://images.unsplash.com/photo-1587202372616-b43abea06c2a?w=500&h=500&fit=crop'
    }
    if (category.includes('case') || category.includes('chassis')) {
      return 'https://images.unsplash.com/photo-1587831990711-23ca6441447b?w=500&h=500&fit=crop'
    }
    if (category.includes('cool') || category.includes('fan')) {
      return 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?w=500&h=500&fit=crop'
    }
    // Default PC parts image
    return 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=500&h=500&fit=crop'
  }

  useEffect(() => {
    fetchProductDetails()
  }, [id])

  const fetchProductDetails = async () => {
    setLoading(true)
    try {
      const [productRes, reviewsRes, specsRes] = await Promise.all([
        api.get(`/products/${id}`),
        api.get(`/reviews/product/${id}`).catch(() => ({ data: [] })),
        api.get(`/specifications/product/${id}`).catch(() => ({ data: [] }))
      ])
      
      setProduct(productRes.data)
      setReviews(reviewsRes.data || [])
      setSpecifications(specsRes.data || [])
    } catch (error) {
      console.error('Error fetching product:', error)
      console.error('Error details:', error.response?.data)
      setProduct(null)
    } finally {
      setLoading(false)
    }
  }

  const handleAddToCart = () => {
    if (product) {
      addToCart(product, quantity)
    }
  }

  const handleBuyNow = () => {
    if (product) {
      addToCart(product, quantity)
      navigate('/checkout')
    }
  }

  const handleQuantityChange = (action) => {
    if (action === 'increase') {
      setQuantity(prev => Math.min(prev + 1, product?.stock_quantity || 10))
    } else if (action === 'decrease') {
      setQuantity(prev => Math.max(prev - 1, 1))
    }
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!user) {
      navigate('/login')
      return
    }
    
    setSubmitting(true)
    try {
      await api.post(`/reviews/product/${id}`, {
        rating: reviewForm.rating,
        comment: reviewForm.comment
      })
      setReviewForm({ rating: 5, comment: '' })
      fetchProductDetails()
    } catch (error) {
      console.error('Error submitting review:', error)
    } finally {
      setSubmitting(false)
    }
  }

  const renderStars = (rating) => {
    return [...Array(5)].map((_, i) => (
      <span key={i} className={`star ${i < rating ? 'filled' : ''}`}>★</span>
    ))
  }

  if (loading) {
    return (
      <div className="product-detail-page">
        <div className="container">
          <div className="loading-skeleton">
            <div className="skeleton-image"></div>
            <div className="skeleton-content">
              <div className="skeleton-line large"></div>
              <div className="skeleton-line medium"></div>
              <div className="skeleton-line small"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="product-detail-page">
        <div className="container">
          <div className="not-found">
            <h2>Product Not Found</h2>
            <p>The product you're looking for doesn't exist or has been removed.</p>
            <Link to="/products" className="btn btn-primary">Browse Products</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="product-detail-page">
      <div className="container">
        {/* Breadcrumb */}
        <nav className="breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/products">Products</Link>
          <span>/</span>
          {product.category_name && (
            <>
              <Link to={`/products?category=${product.category_id}`}>{product.category_name}</Link>
              <span>/</span>
            </>
          )}
          <span className="current">{product.name}</span>
        </nav>

        {/* Product Main Section */}
        <div className="product-main">
          {/* Product Gallery */}
          <div className="product-gallery">
            <div className="main-image">
              <img 
                src={product.image_url || getPlaceholderImage()} 
                alt={product.name}
                onError={(e) => {
                  e.target.src = getPlaceholderImage()
                }}
              />
              {product.stock_quantity <= 5 && product.stock_quantity > 0 && (
                <span className="low-stock-badge">Only {product.stock_quantity} left!</span>
              )}
            </div>
          </div>

          {/* Product Info */}
          <div className="product-info">
            <div className="product-brand">{product.brand}</div>
            <h1 className="product-title">{product.name}</h1>
            
            <div className="product-rating">
              <div className="stars">{renderStars(Math.round(product.avg_rating || 0))}</div>
              <span className="rating-text">
                {product.avg_rating?.toFixed(1) || '0.0'} ({reviews.length} reviews)
              </span>
            </div>

            <div className="product-price-section">
              <span className="current-price">${product.base_price}</span>
              {product.original_price && (
                <span className="original-price">${product.original_price}</span>
              )}
              {product.discount && (
                <span className="discount-badge">-{product.discount}%</span>
              )}
            </div>

            <div className="product-availability">
              {product.stock_quantity > 0 ? (
                <span className="in-stock">✓ In Stock</span>
              ) : (
                <span className="out-of-stock">✗ Out of Stock</span>
              )}
            </div>

            <p className="product-short-desc">{product.description}</p>

            {/* Quantity Selector - Hidden for Admin */}
            {!user?.is_admin && (
              <div className="quantity-section">
                <label>Quantity:</label>
                <div className="quantity-selector">
                  <button onClick={() => handleQuantityChange('decrease')} disabled={quantity <= 1}>−</button>
                  <input type="number" value={quantity} readOnly />
                  <button onClick={() => handleQuantityChange('increase')} disabled={quantity >= (product.stock_quantity || 10)}>+</button>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="product-actions">
              {user?.is_admin ? (
                <button 
                  className="btn btn-primary"
                  onClick={() => navigate(`/admin?edit=${product.product_id}`)}
                  style={{ width: '100%' }}
                >
                  <span className="icon">✏️</span> Edit Product Details
                </button>
              ) : (
                <>
                  <button 
                    className="btn btn-primary btn-buy-now"
                    onClick={handleBuyNow}
                    disabled={product.stock_quantity <= 0}
                  >
                    Buy Now
                  </button>
                  <button 
                    className="btn btn-outline btn-add-cart"
                    onClick={handleAddToCart}
                    disabled={product.stock_quantity <= 0}
                  >
                    <span className="icon">🛒</span> Add to Cart
                  </button>
                  <button className="btn btn-icon btn-wishlist">
                    <span className="icon">♡</span>
                  </button>
                </>
              )}
            </div>

            {/* Product Meta */}
            <div className="product-meta">
              <div className="meta-item">
                <span className="label">SKU:</span>
                <span className="value">OBS-{product.product_id?.toString().padStart(5, '0')}</span>
              </div>
              <div className="meta-item">
                <span className="label">Category:</span>
                <Link to={`/products?category=${product.category_id}`} className="value link">
                  {product.category_name || 'Uncategorized'}
                </Link>
              </div>
              <div className="meta-item">
                <span className="label">Brand:</span>
                <span className="value">{product.brand}</span>
              </div>
            </div>

            {/* Guarantees */}
            <div className="product-guarantees">
              <div className="guarantee-item">
                <span className="icon">🚚</span>
                <span>Free Shipping</span>
              </div>
              <div className="guarantee-item">
                <span className="icon">🔄</span>
                <span>30-Day Returns</span>
              </div>
              <div className="guarantee-item">
                <span className="icon">🛡️</span>
                <span>2 Year Warranty</span>
              </div>
            </div>
          </div>
        </div>

        {/* Product Tabs */}
        <div className="product-tabs">
          <div className="tabs-header">
            <button 
              className={`tab-btn ${activeTab === 'description' ? 'active' : ''}`}
              onClick={() => setActiveTab('description')}
            >
              Description
            </button>
            <button 
              className={`tab-btn ${activeTab === 'specifications' ? 'active' : ''}`}
              onClick={() => setActiveTab('specifications')}
            >
              Specifications
            </button>
            <button 
              className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
              onClick={() => setActiveTab('reviews')}
            >
              Reviews ({reviews.length})
            </button>
          </div>

          <div className="tabs-content">
            {activeTab === 'description' && (
              <div className="tab-pane description-pane">
                <h3>Product Description</h3>
                <p>{product.description}</p>
                <div className="features-list">
                  <h4>Key Features:</h4>
                  <ul>
                    <li>High-quality components for maximum performance</li>
                    <li>Built for durability and long-lasting use</li>
                    <li>Compatible with major platforms and systems</li>
                    <li>Easy installation and setup</li>
                    <li>Backed by manufacturer warranty</li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'specifications' && (
              <div className="tab-pane specifications-pane">
                <h3>Technical Specifications</h3>
                {specifications.length > 0 ? (
                  <table className="specs-table">
                    <tbody>
                      {specifications.map((spec, index) => (
                        <tr key={index}>
                          <th>{spec.spec_name}</th>
                          <td>{spec.value} {spec.unit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="no-specs">No specifications available for this product.</p>
                )}
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="tab-pane reviews-pane">
                <div className="reviews-header">
                  <h3>Customer Reviews</h3>
                  <div className="overall-rating">
                    <div className="rating-number">{product.avg_rating?.toFixed(1) || '0.0'}</div>
                    <div className="rating-stars">{renderStars(Math.round(product.avg_rating || 0))}</div>
                    <div className="rating-count">{reviews.length} reviews</div>
                  </div>
                </div>

                {/* Review Form */}
                {user && (
                  <form className="review-form" onSubmit={handleReviewSubmit}>
                    <h4>Write a Review</h4>
                    <div className="form-group">
                      <label>Your Rating</label>
                      <div className="star-rating">
                        {[1, 2, 3, 4, 5].map(star => (
                          <button
                            key={star}
                            type="button"
                            className={`star-btn ${star <= reviewForm.rating ? 'active' : ''}`}
                            onClick={() => setReviewForm(prev => ({ ...prev, rating: star }))}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Your Review</label>
                      <textarea
                        value={reviewForm.comment}
                        onChange={(e) => setReviewForm(prev => ({ ...prev, comment: e.target.value }))}
                        placeholder="Share your experience with this product..."
                        rows={4}
                        required
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? 'Submitting...' : 'Submit Review'}
                    </button>
                  </form>
                )}

                {!user && (
                  <div className="login-prompt">
                    <p>Please <Link to="/login">login</Link> to write a review.</p>
                  </div>
                )}

                {/* Reviews List */}
                <div className="reviews-list">
                  {reviews.length > 0 ? (
                    reviews.map(review => (
                      <div key={review.review_id} className="review-item">
                        <div className="review-header">
                          <div className="reviewer-info">
                            <div className="reviewer-avatar">
                              {review.user_name?.charAt(0).toUpperCase() || 'U'}
                            </div>
                            <div className="reviewer-details">
                              <span className="reviewer-name">{review.user_name || 'Anonymous'}</span>
                              <span className="review-date">
                                {new Date(review.review_date).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          <div className="review-rating">
                            {renderStars(review.rating)}
                          </div>
                        </div>
                        <p className="review-comment">{review.comment}</p>
                      </div>
                    ))
                  ) : (
                    <p className="no-reviews">No reviews yet. Be the first to review this product!</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductDetail
