import { useState, useEffect, useContext, useRef } from 'react'
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom'
import { CartContext } from '../context/CartContext'
import { AuthContext } from '../context/AuthContext'
import { useWishlist } from '../context/WishlistContext'
import { useDialog } from '../context/DialogContext'
import { FALLBACK_PRODUCT_IMAGE, resolveImageUrl } from '../utils/image'
import api, { reviewService } from '../services/api'
import './ProductDetail.css'

function ProductDetail() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { addToCart } = useContext(CartContext)
  const { user } = useContext(AuthContext)
  const { isInWishlist, toggleItem } = useWishlist()
  const { confirmDialog } = useDialog()

  const [product, setProduct] = useState(null)
  const [reviewData, setReviewData] = useState({ reviews: [], stats: null, pagination: null })
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [activeTab, setActiveTab] = useState('description')

  const searchParams = new URLSearchParams(location.search)
  const reviewOnlyMode = searchParams.get('mode') === 'review'
  const requestedTab = searchParams.get('tab')

  // Image gallery state
  const [selectedImage, setSelectedImage] = useState(0)
  const [zoomedImage, setZoomedImage] = useState(null)

  // Review form state
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' })
  const selectedRatingRef = useRef(5)
  const [reviewImages, setReviewImages] = useState([])
  const [imagePreviews, setImagePreviews] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [reviewError, setReviewError] = useState('')
  const [reviewSort, setReviewSort] = useState('newest')
  const [reviewRatingFilter, setReviewRatingFilter] = useState(null)
  const [reviewVerifiedFilter, setReviewVerifiedFilter] = useState(false)
  const [reviewPage, setReviewPage] = useState(1)
  const [canReview, setCanReview] = useState(false)
  const [hasReviewed, setHasReviewed] = useState(false)
  const [userReviewRecord, setUserReviewRecord] = useState(null)

  // Editing state
  const [editingReview, setEditingReview] = useState(null)

  // Lightbox for review images
  const [lightboxImg, setLightboxImg] = useState(null)

  // Added to cart feedback
  const [addedToCart, setAddedToCart] = useState(false)
  const [wishlistSubmitting, setWishlistSubmitting] = useState(false)

  // Get stock status information
  const getStockStatus = () => {
    const stock = product?.stock_quantity || 0

    if (stock === 0) {
      return {
        status: 'out-of-stock',
        label: 'Out of Stock',
        message: 'Soon Available',
        percentage: 0,
        color: '#6b7280'
      }
    } else if (stock <= 5) {
      return {
        status: 'low-stock',
        label: `Only ${stock} Left!`,
        message: 'Stock Running Low',
        percentage: (stock / 5) * 100,
        color: '#ef4444'
      }
    } else if (stock <= 20) {
      return {
        status: 'medium-stock',
        label: 'In Stock',
        message: `${stock} Units Available`,
        percentage: 66,
        color: '#f59e0b'
      }
    } else {
      return {
        status: 'high-stock',
        label: 'In Stock',
        message: 'High Availability',
        percentage: 100,
        color: '#22c55e'
      }
    }
  }

  useEffect(() => {
    fetchProductDetails()
    setSelectedImage(0)
    setQuantity(1)
    setActiveTab(requestedTab === 'reviews' ? 'reviews' : 'description')
    if (reviewOnlyMode) {
      setReviewSort('newest')
      setReviewRatingFilter(null)
      setReviewVerifiedFilter(false)
      setReviewPage(1)
    }
  }, [id, requestedTab])

  useEffect(() => {
    if (product) fetchReviews()
  }, [reviewSort, reviewRatingFilter, reviewVerifiedFilter, reviewPage])

  const refreshUserReviewState = async () => {
    if (!user) {
      setHasReviewed(false)
      setUserReviewRecord(null)
      return
    }

    try {
      const myReviewsRes = await reviewService.getMyReviews()
      const myReviews = myReviewsRes.data || []
      const own = myReviews.find(r => String(r.product_id) === String(id)) || null
      setUserReviewRecord(own)
      setHasReviewed(!!own)

      if (reviewOnlyMode) {
        const rating = Number(own?.rating || 5)
        selectedRatingRef.current = rating
        setReviewForm({ rating, title: own?.title || '', comment: own?.comment || '' })
        setEditingReview(own)
      }
    } catch {
      setHasReviewed(false)
      setUserReviewRecord(null)
    }
  }

  const fetchProductDetails = async () => {
    setLoading(true)
    try {
      const productRes = await api.get(`/products/${id}`)
      setProduct(productRes.data)
      await fetchReviews()
      if (user) {
        try {
          const eligibleRes = await reviewService.getEligible()
          const eligible = eligibleRes.data || []
          const found = eligible.find(e => String(e.product_id) === String(id))
          setCanReview(!!found)
        } catch { setCanReview(false) }

        await refreshUserReviewState()
      }
    } catch (error) {
      console.error('Error fetching product:', error)
      setProduct(null)
    } finally {
      setLoading(false)
    }
  }

  const fetchReviews = async () => {
    try {
      const params = { page: reviewPage, limit: 10, sort: reviewSort }
      if (reviewRatingFilter) params.rating = reviewRatingFilter
      if (reviewVerifiedFilter) params.verified = 'true'
      const res = await reviewService.getProductReviews(id, params)
      setReviewData(res.data)
    } catch {
      setReviewData({ reviews: [], stats: null, pagination: null })
    }
  }

  const handleAddToCart = (e) => {
    if (product) {
      const sourceRect = e?.currentTarget?.getBoundingClientRect?.()
      addToCart(product, quantity, { sourceRect })
      setAddedToCart(true)
      setTimeout(() => setAddedToCart(false), 2000)
    }
  }

  const handleBuyNow = async (e) => {
    if (product) {
      const sourceRect = e?.currentTarget?.getBoundingClientRect?.()
      const result = await addToCart(product, quantity, { sourceRect })
      if (result?.firstAddAnimated) {
        await new Promise((resolve) => setTimeout(resolve, 380))
      }
      navigate('/checkout')
    }
  }

  const handleQuantityChange = (action) => {
    if (action === 'increase') setQuantity(prev => Math.min(prev + 1, product?.stock_quantity || 10))
    else if (action === 'decrease') setQuantity(prev => Math.max(prev - 1, 1))
  }

  const handleQuantityInput = (e) => {
    const val = parseInt(e.target.value)
    if (!isNaN(val) && val >= 1 && val <= (product?.stock_quantity || 10)) setQuantity(val)
  }

  const handleToggleWishlist = async () => {
    if (!user) {
      navigate('/login')
      return
    }

    try {
      setWishlistSubmitting(true)
      await toggleItem(product.product_id)
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to update wishlist')
    } finally {
      setWishlistSubmitting(false)
    }
  }

  // ── Review image handling ───────────────────────────────────
  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files).slice(0, 5 - reviewImages.length)
    if (files.length === 0) return
    setReviewImages(prev => [...prev, ...files])
    files.forEach(file => {
      const reader = new FileReader()
      reader.onloadend = () => setImagePreviews(prev => [...prev, reader.result])
      reader.readAsDataURL(file)
    })
  }

  const removeImagePreview = (index) => {
    setReviewImages(prev => prev.filter((_, i) => i !== index))
    setImagePreviews(prev => prev.filter((_, i) => i !== index))
  }

  // ── Submit review ───────────────────────────────────────────
  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!user) return navigate('/login')
    setReviewError('')
    setSubmitting(true)
    try {
      const ratingToSubmit = Math.max(1, Math.min(5, Number(selectedRatingRef.current || reviewForm.rating || 5)))
      const formData = new FormData()
      formData.append('product_id', id)
      formData.append('rating', String(ratingToSubmit))
      if (reviewForm.title) formData.append('title', reviewForm.title)
      if (reviewForm.comment) formData.append('comment', reviewForm.comment)
      reviewImages.forEach(file => formData.append('images', file))

      let reviewIdForUpdate = editingReview?.review_id || userReviewRecord?.review_id

      // Safety: re-check my reviews before create to avoid false "already reviewed" conflicts.
      if (!reviewIdForUpdate && user) {
        try {
          const myReviewsRes = await reviewService.getMyReviews()
          const myReviews = myReviewsRes.data || []
          const own = myReviews.find(r => String(r.product_id) === String(id))
          if (own?.review_id) {
            reviewIdForUpdate = own.review_id
            setUserReviewRecord(own)
            setEditingReview(own)
            setHasReviewed(true)
          }
        } catch {
          // Ignore lookup failures and continue with create path.
        }
      }

      if (reviewIdForUpdate) {
        await reviewService.updateReview(reviewIdForUpdate, formData)
      } else {
        try {
          await reviewService.createReview(formData)
        } catch (error) {
          // If create conflicts, convert it to update so last submission is always saved.
          if (error?.response?.status === 409 && user) {
            const myReviewsRes = await reviewService.getMyReviews()
            const myReviews = myReviewsRes.data || []
            const own = myReviews.find(r => String(r.product_id) === String(id))
            if (own?.review_id) {
              setUserReviewRecord(own)
              setEditingReview(own)
              setHasReviewed(true)
              await reviewService.updateReview(own.review_id, formData)
            } else {
              throw error
            }
          } else {
            throw error
          }
        }
      }

      if (!reviewOnlyMode) {
        selectedRatingRef.current = 5
        setReviewForm({ rating: 5, title: '', comment: '' })
      }
      setReviewImages([])
      setImagePreviews([])
      await fetchReviews()
      await refreshUserReviewState()

      if (!reviewOnlyMode) {
        setCanReview(false)
      }
    } catch (error) {
      setReviewError(error.response?.data?.message || 'Failed to submit review')
    } finally {
      setSubmitting(false)
    }
  }

  const startEditing = (review) => {
    selectedRatingRef.current = Number(review.rating || 5)
    setEditingReview(review)
    setReviewForm({ rating: Number(review.rating || 5), title: review.title || '', comment: review.comment || '' })
    setReviewImages([])
    setImagePreviews([])
    setActiveTab('reviews')
    window.scrollTo({ top: document.querySelector('.product-tabs')?.offsetTop - 20, behavior: 'smooth' })
  }

  const cancelEditing = () => {
    setEditingReview(null)
    selectedRatingRef.current = 5
    setReviewForm({ rating: 5, title: '', comment: '' })
    setReviewImages([])
    setImagePreviews([])
  }

  const handleDeleteReview = async (reviewId) => {
    if (!(await confirmDialog('Delete this review?'))) return
    try {
      await reviewService.deleteReview(reviewId)
      await fetchReviews()
      await refreshUserReviewState()
      setCanReview(true)
      setHasReviewed(false)
    } catch (error) {
      console.error('Delete failed:', error)
    }
  }

  const setSelectedRating = (star) => {
    const value = Math.max(1, Math.min(5, Number(star || 5)))
    selectedRatingRef.current = value
    setReviewForm(prev => ({ ...prev, rating: value }))
  }

  const renderStars = (rating) =>
    [...Array(5)].map((_, i) => <span key={i} className={`star ${i < rating ? 'filled' : ''}`}>★</span>)

  // Build images array for gallery
  const productImages = (() => {
    const imgs = []
    if (product?.images && Array.isArray(product.images) && product.images.length > 0) {
      product.images.forEach(img => {
        const url = resolveImageUrl(img.image_url)
        if (url) imgs.push(url)
      })
    }
    if (product?.image_url && imgs.length === 0) {
      const url = resolveImageUrl(product.image_url)
      if (url) imgs.push(url)
    }
    if (imgs.length === 0) imgs.push(FALLBACK_PRODUCT_IMAGE)
    return imgs
  })()

  // Specifications from JSONB
  const specifications = product?.specifications || {}
  const specsArray = Object.entries(specifications).map(([key, value]) => ({
    spec_name: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    spec_value: value
  }))

  const { reviews, stats, pagination } = reviewData
  const currentUserId = Number(user?.user_id || user?.id || 0)
  const currentUserReview = (reviews || []).find(r => Number(r.user_id) === currentUserId)

  // ── Loading state ───────────────────────────────────────────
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
              <div className="skeleton-line medium"></div>
              <div className="skeleton-line small"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── Not found state ─────────────────────────────────────────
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

  const finalPrice = product.final_price || product.base_price
  const savingsAmount = product.savings_amount || (product.discount_percentage > 0 ? (product.base_price * product.discount_percentage / 100).toFixed(2) : 0)
  const averageRatingRaw = Number(stats?.avg_rating || product.avg_rating || 0)
  const averageRatingCeil = Math.ceil(averageRatingRaw)
  const wishlisted = isInWishlist(product.product_id)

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

        {/* ═══ Product Main Section ═══ */}
        {!reviewOnlyMode && <div className="product-main">
          {/* Image Gallery */}
          <div className="product-gallery">
            <div className="main-image">
              <img
                src={productImages[selectedImage]}
                alt={product.name}
                onClick={() => setZoomedImage(productImages[selectedImage])}
                onError={(e) => { e.currentTarget.src = FALLBACK_PRODUCT_IMAGE }}
              />
              {product.stock_quantity <= 5 && product.stock_quantity > 0 && (
                <span className="low-stock-badge">Only {product.stock_quantity} left!</span>
              )}
              {product.discount_percentage > 0 && (
                <span className="sale-badge">-{Math.round(product.discount_percentage)}%</span>
              )}
              {productImages.length > 1 && (
                <>
                  <button className="gallery-nav gallery-prev" onClick={() => setSelectedImage(i => (i - 1 + productImages.length) % productImages.length)}>‹</button>
                  <button className="gallery-nav gallery-next" onClick={() => setSelectedImage(i => (i + 1) % productImages.length)}>›</button>
                </>
              )}
            </div>
            {productImages.length > 1 && (
              <div className="image-thumbnails">
                {productImages.map((img, idx) => (
                  <button
                    key={idx}
                    className={`thumbnail${idx === selectedImage ? ' active' : ''}`}
                    onClick={() => setSelectedImage(idx)}
                  >
                    <img src={img} alt={`${product.name} ${idx + 1}`} onError={(e) => { e.currentTarget.src = FALLBACK_PRODUCT_IMAGE }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="product-info">
            {product.brand && <div className="product-brand">{product.brand}</div>}
            <h1 className="product-title">{product.name}</h1>

            <div className="product-rating" onClick={() => { setActiveTab('reviews'); document.querySelector('.product-tabs')?.scrollIntoView({ behavior: 'smooth' }) }} style={{ cursor: 'pointer' }}>
              <div className="stars">{renderStars(averageRatingCeil)}</div>
              <span className="rating-text">
                {averageRatingCeil.toFixed(1)} ({stats?.total_reviews || reviews.length} reviews)
              </span>
            </div>

            <div className="product-price-section">
              <span className="current-price">${Number(finalPrice).toFixed(2)}</span>
              {product.discount_percentage > 0 && (
                <>
                  <span className="original-price">${Number(product.base_price).toFixed(2)}</span>
                  <span className="discount-badge">-{Math.round(product.discount_percentage)}% OFF</span>
                  <span className="savings-text">You save ${Number(savingsAmount).toFixed(2)}</span>
                </>
              )}
            </div>

            {/* Stock Status Section */}
            <div className="product-stock-status">
              <div className="stock-status-header-detail">
                <div className="stock-status-info">
                  <span className={`stock-status-label-detail ${getStockStatus().status}`}>
                    {getStockStatus().label}
                  </span>
                  <span className="stock-status-message-detail">{getStockStatus().message}</span>
                </div>
                {product.stock_quantity > 0 && (
                  <span className="stock-count-detail">{product.stock_quantity} units</span>
                )}
              </div>
              <div className="stock-status-bar-detail">
                <div
                  className={`stock-status-fill-detail ${getStockStatus().status}`}
                  style={{
                    width: `${getStockStatus().percentage}%`,
                    backgroundColor: getStockStatus().color
                  }}
                />
              </div>
            </div>

            {product.description && <p className="product-short-desc">{product.description}</p>}

            {/* Quick Specs Preview */}
            {specsArray.length > 0 && (
              <div className="quick-specs">
                {specsArray.slice(0, 4).map((spec, i) => (
                  <div key={i} className="quick-spec-item">
                    <span className="quick-spec-label">{spec.spec_name}</span>
                    <span className="quick-spec-value">{String(spec.spec_value)}</span>
                  </div>
                ))}
                {specsArray.length > 4 && (
                  <button className="view-all-specs-link" onClick={() => { setActiveTab('specifications'); document.querySelector('.product-tabs')?.scrollIntoView({ behavior: 'smooth' }) }}>
                    View all {specsArray.length} specifications →
                  </button>
                )}
              </div>
            )}

            {/* Quantity + Actions */}
            {product.stock_quantity > 0 && user && !user?.is_admin && !user?.is_delivery_man && (
              <div className="quantity-section">
                <label>Quantity:</label>
                <div className="quantity-selector">
                  <button onClick={() => handleQuantityChange('decrease')} disabled={quantity <= 1}>−</button>
                  <input type="number" value={quantity} onChange={handleQuantityInput} min={1} max={product.stock_quantity || 10} />
                  <button onClick={() => handleQuantityChange('increase')} disabled={quantity >= (product.stock_quantity || 10)}>+</button>
                </div>
              </div>
            )}

            <div className="product-actions">
              {user?.is_admin ? (
                <button className="btn btn-primary" onClick={() => navigate(`/admin?edit=${product.product_id}`)} style={{ width: '100%' }}>
                  <span className="icon">✏️</span> Edit Product Details
                </button>
              ) : !user ? (
                <div className="login-required-note">Login first if you want to buy.</div>
              ) : user?.is_delivery_man ? (
                <button className="btn btn-secondary" disabled style={{ width: '100%' }}>
                  Delivery accounts cannot purchase products
                </button>
              ) : product.stock_quantity <= 0 ? (
                <button className="btn btn-secondary btn-out-of-stock" disabled style={{ width: '100%' }}>
                  <span className="icon">✗</span> Out of Stock
                </button>
              ) : (
                <>
                  <button className="btn btn-primary btn-buy-now" onClick={handleBuyNow}>
                    Buy Now
                  </button>
                  <button className={`btn btn-outline btn-add-cart${addedToCart ? ' added' : ''}`} onClick={handleAddToCart}>
                    <span className="icon">{addedToCart ? '✓' : '🛒'}</span> {addedToCart ? 'Added!' : 'Add to Cart'}
                  </button>
                  <button
                    className={`btn btn-wishlist${wishlisted ? ' wishlisted' : ''}`}
                    onClick={handleToggleWishlist}
                    disabled={wishlistSubmitting}
                    title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                  >
                    <span className="icon">{wishlisted ? '✓' : '🔖'}</span>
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
                <Link to={`/products?category=${product.category_id}`} className="value link">{product.category_name || 'Uncategorized'}</Link>
              </div>
              {product.brand && (
                <div className="meta-item">
                  <span className="label">Brand:</span>
                  <Link to={`/products?brand=${product.brand}`} className="value link">{product.brand}</Link>
                </div>
              )}
              {product.shipping_estimate && (
                <div className="meta-item">
                  <span className="label">Shipping:</span>
                  <span className="value">{product.shipping_estimate}</span>
                </div>
              )}
            </div>

            <div className="product-guarantees">
              <div className="guarantee-item"><span className="icon">🚚</span><span>Free Shipping</span></div>
              <div className="guarantee-item"><span className="icon">🔄</span><span>30-Day Returns</span></div>
              <div className="guarantee-item"><span className="icon">🛡️</span><span>2 Year Warranty</span></div>
            </div>
          </div>
        </div>}

        {/* ═══ Product Tabs ═══ */}
        <div className="product-tabs">
          <div className="tabs-header">
            <button className={`tab-btn${activeTab === 'description' ? ' active' : ''}`} onClick={() => setActiveTab('description')}>
              Description
            </button>
            <button className={`tab-btn${activeTab === 'specifications' ? ' active' : ''}`} onClick={() => setActiveTab('specifications')}>
              Specifications {specsArray.length > 0 && `(${specsArray.length})`}
            </button>
            <button className={`tab-btn${activeTab === 'reviews' ? ' active' : ''}`} onClick={() => setActiveTab('reviews')}>
              Reviews ({stats?.total_reviews || reviews.length || 0})
            </button>
          </div>

          <div className="tabs-content">
            {/* ── Description Tab ─────────────────────── */}
            {activeTab === 'description' && (
              <div className="tab-pane description-pane">
                <h3>Product Description</h3>
                <p>{product.description || 'No description available.'}</p>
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

            {/* ── Specifications Tab ─────────────────── */}
            {activeTab === 'specifications' && (
              <div className="tab-pane specifications-pane">
                <h3>Technical Specifications</h3>
                {specsArray.length > 0 ? (
                  <table className="specs-table">
                    <tbody>
                      {specsArray.map((spec, index) => (
                        <tr key={index}>
                          <th>{spec.spec_name}</th>
                          <td>{String(spec.spec_value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="no-specs">No specifications available for this product.</p>
                )}
              </div>
            )}

            {/* ── Reviews Tab ────────────────────────── */}
            {activeTab === 'reviews' && (
              <div className="tab-pane reviews-pane">
                {/* Rating Summary */}
                {!reviewOnlyMode && <div className="reviews-summary">
                  <div className="rating-big">
                    <span className="rating-number">{averageRatingCeil.toFixed(1)}</span>
                    <div className="rating-stars">{renderStars(averageRatingCeil)}</div>
                    <span className="rating-count">{stats?.total_reviews || 0} reviews</span>
                    {stats?.verified_count > 0 && <span className="verified-badge-summary">✓ {stats.verified_count} verified</span>}
                  </div>
                  <div className="rating-distribution">
                    {[5, 4, 3, 2, 1].map(star => {
                      const count = stats?.distribution?.[star] || 0
                      const pct = stats?.total_reviews > 0 ? (count / stats.total_reviews * 100) : 0
                      return (
                        <button
                          key={star}
                          className={`dist-row${reviewRatingFilter === star ? ' active-filter' : ''}`}
                          onClick={() => {
                            setReviewRatingFilter(prev => prev === star ? null : star)
                            setReviewPage(1)
                          }}
                          title={`Filter by ${star} star reviews`}
                        >
                          <span className="dist-label">{star} ★</span>
                          <div className="dist-bar-bg">
                            <div className="dist-bar-fill" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="dist-count">{count}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>}

                {/* Review Controls — Sort + Filters */}
                {!reviewOnlyMode && <div className="reviews-controls">
                  <div className="reviews-filter-group">
                    {reviewRatingFilter && (
                      <button className="filter-chip active" onClick={() => { setReviewRatingFilter(null); setReviewPage(1) }}>
                        {reviewRatingFilter} ★ ×
                      </button>
                    )}
                    <button
                      className={`filter-chip${reviewVerifiedFilter ? ' active' : ''}`}
                      onClick={() => { setReviewVerifiedFilter(v => !v); setReviewPage(1) }}
                    >
                      ✓ Verified Only
                    </button>
                  </div>
                  <select value={reviewSort} onChange={(e) => { setReviewSort(e.target.value); setReviewPage(1) }} className="review-sort-select">
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="highest">Highest Rated</option>
                    <option value="lowest">Lowest Rated</option>
                  </select>
                </div>}

                {/* Review Form */}
                {user && (reviewOnlyMode || canReview || editingReview) && (
                  <form className="review-form" onSubmit={handleReviewSubmit}>
                    {!reviewOnlyMode && <h4>{editingReview ? 'Edit Your Review' : 'Write a Review'}</h4>}
                    {reviewError && <div className="review-error">{reviewError}</div>}

                    <div className="form-group">
                      {!reviewOnlyMode && <label>Your Rating</label>}
                      <div className="star-rating-input">
                        {[1, 2, 3, 4, 5].map(star => (
                          <button key={star} type="button" className={`star-btn ${star <= reviewForm.rating ? 'active' : ''}`}
                            onClick={() => setSelectedRating(star)}>★</button>
                        ))}
                        {!reviewOnlyMode && <span className="rating-label">{['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][reviewForm.rating]}</span>}
                      </div>
                    </div>

                    {!reviewOnlyMode && <div className="form-group">
                      <label>Review Title <span className="optional">(optional)</span></label>
                      <input type="text" value={reviewForm.title} onChange={(e) => setReviewForm(prev => ({ ...prev, title: e.target.value }))} placeholder="Summarize your experience" maxLength={255} />
                    </div>}

                    {!reviewOnlyMode && <div className="form-group">
                      <label>Your Review</label>
                      <textarea value={reviewForm.comment} onChange={(e) => setReviewForm(prev => ({ ...prev, comment: e.target.value }))} placeholder="Share your experience with this product..." rows={4} />
                    </div>}

                    {!reviewOnlyMode && <div className="form-group">
                      <label>Add Photos <span className="optional">(up to 5)</span></label>
                      <div className="image-upload-area">
                        {imagePreviews.map((src, i) => (
                          <div key={i} className="image-preview-thumb">
                            <img src={src} alt={`Preview ${i + 1}`} />
                            <button type="button" className="remove-preview" onClick={() => removeImagePreview(i)}>×</button>
                          </div>
                        ))}
                        {reviewImages.length < 5 && (
                          <label className="image-upload-btn">
                            <span>+</span>
                            <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" multiple onChange={handleImageSelect} hidden />
                          </label>
                        )}
                      </div>
                    </div>}

                    <div className="review-form-actions">
                      <button type="submit" className="btn btn-primary" disabled={submitting}>
                        {submitting ? 'Submitting...' : 'Submit Review'}
                      </button>
                      {editingReview && !reviewOnlyMode && <button type="button" className="btn btn-outline" onClick={cancelEditing}>Cancel</button>}
                    </div>
                  </form>
                )}

                {user && !reviewOnlyMode && hasReviewed && !editingReview && !canReview && (
                  <div className="already-reviewed-notice">
                    ✓ You have already reviewed this product.
                    {currentUserReview && (
                      <button type="button" className="edit-btn" onClick={() => startEditing(currentUserReview)} style={{ marginLeft: 10 }}>
                        Edit Your Review
                      </button>
                    )}
                  </div>
                )}
                {!user && <div className="login-prompt"><p>Please <Link to="/login">log in</Link> to write a review.</p></div>}
                {user && !reviewOnlyMode && !canReview && !hasReviewed && (
                  <div className="purchase-required-notice">You must purchase this product before you can leave a review.</div>
                )}

                {/* Reviews List */}
                {!reviewOnlyMode && <div className="reviews-list">
                  {reviews.length > 0 ? reviews.map(review => (
                    <div key={review.review_id} className="review-item">
                      <div className="review-header">
                        <div className="reviewer-info">
                          <div className="reviewer-avatar">
                            {review.first_name?.charAt(0).toUpperCase() || review.user_name?.charAt(0).toUpperCase() || 'U'}
                          </div>
                          <div className="reviewer-details">
                            <span className="reviewer-name">{review.user_name || 'Anonymous'}</span>
                            {review.is_verified_purchase && <span className="verified-badge">✓ Verified Purchase</span>}
                            <span className="review-date">
                              {new Date(review.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                            </span>
                          </div>
                        </div>
                        <div className="review-rating">{renderStars(review.rating)}</div>
                      </div>

                      {review.title && <h4 className="review-title">{review.title}</h4>}
                      <p className="review-comment">{review.comment}</p>

                      {review.images && review.images.length > 0 && (
                        <div className="review-images">
                          {review.images.map(img => (
                            <img
                              key={img.image_id}
                              src={resolveImageUrl(img.image_url)}
                              alt="Review"
                              className="review-thumb"
                              onClick={() => setLightboxImg(resolveImageUrl(img.image_url))}
                              onError={(e) => { e.currentTarget.src = FALLBACK_PRODUCT_IMAGE }}
                            />
                          ))}
                        </div>
                      )}

                      <div className="review-actions">
                        {user && currentUserId === Number(review.user_id) && (
                          <>
                            <button className="edit-btn" onClick={() => startEditing(review)}>Edit</button>
                            <button className="delete-btn" onClick={() => handleDeleteReview(review.review_id)}>Delete</button>
                          </>
                        )}
                      </div>
                    </div>
                  )) : (
                    <p className="no-reviews">
                      {reviewRatingFilter || reviewVerifiedFilter
                        ? 'No reviews match the current filter. Try removing filters.'
                        : 'No reviews yet. Be the first to review this product!'}
                    </p>
                  )}
                </div>}

                {/* Pagination */}
                {!reviewOnlyMode && pagination && pagination.totalPages > 1 && (
                  <div className="review-pagination">
                    <button disabled={reviewPage <= 1} onClick={() => setReviewPage(p => p - 1)}>← Prev</button>
                    <span>Page {pagination.page} of {pagination.totalPages}</span>
                    <button disabled={reviewPage >= pagination.totalPages} onClick={() => setReviewPage(p => p + 1)}>Next →</button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Image Lightbox (product + review) */}
        {(lightboxImg || zoomedImage) && (
          <div className="review-lightbox" onClick={() => { setLightboxImg(null); setZoomedImage(null) }}>
            <div className="lightbox-content" onClick={e => e.stopPropagation()}>
              <button className="lightbox-close" onClick={() => { setLightboxImg(null); setZoomedImage(null) }}>×</button>
              <img src={lightboxImg || zoomedImage} alt="Full size" />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default ProductDetail
