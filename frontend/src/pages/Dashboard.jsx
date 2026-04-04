import { useState, useContext, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import { useDialog } from '../context/DialogContext'
import { FALLBACK_PRODUCT_IMAGE, getProductImageUrl, resolveImageUrl } from '../utils/image'
import api, { reviewService } from '../services/api'
import './Dashboard.css'

function Dashboard() {
  const { user, logout, isAuthenticated } = useContext(AuthContext)
  const { confirmDialog } = useDialog()
  const navigate = useNavigate()
  
  const [orders, setOrders] = useState([])
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalSpent: 0,
    pendingOrders: 0
  })
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  // Reviews state
  const [myReviews, setMyReviews] = useState([])
  const [eligibleProducts, setEligibleProducts] = useState([])
  const [reviewForm, setReviewForm] = useState({ product_id: '', rating: 5, title: '', comment: '' })
  const [reviewImages, setReviewImages] = useState([])
  const [imagePreviews, setImagePreviews] = useState([])
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewError, setReviewError] = useState('')
  const [editingReview, setEditingReview] = useState(null)
  const [lightboxImg, setLightboxImg] = useState(null)

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    if (user?.is_delivery_man) {
      navigate('/delivery-dashboard')
      return
    }
    fetchDashboardData()
  }, [isAuthenticated, navigate, user])

  const fetchDashboardData = async () => {
    setLoading(true)
    try {
      // Fetch orders
      const ordersRes = await api.get('/orders/my-orders').catch(() => ({ data: [] }))
      const ordersData = ordersRes.data || []
      setOrders(ordersData.slice(0, 5))
      
      // Calculate stats
      const totalSpent = ordersData.reduce((sum, order) => sum + parseFloat(order.total_amount || 0), 0)
      const pendingOrders = ordersData.filter(o => o.order_status === 'pending' || o.order_status === 'processing').length
      
      setStats({
        totalOrders: ordersData.length,
        totalSpent: totalSpent,
        pendingOrders: pendingOrders
      })

    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  // ── Reviews tab data ──────────────────────────────────────────
  const fetchReviewsData = async () => {
    try {
      const [reviewsRes, eligibleRes] = await Promise.all([
        reviewService.getMyReviews().catch(() => ({ data: [] })),
        reviewService.getEligible().catch(() => ({ data: [] }))
      ])
      setMyReviews(reviewsRes.data || [])
      setEligibleProducts(eligibleRes.data || [])
    } catch (error) {
      console.error('Error fetching reviews data:', error)
    }
  }

  useEffect(() => {
    if (activeTab === 'reviews' && isAuthenticated) fetchReviewsData()
  }, [activeTab])

  const handleReviewImageSelect = (e) => {
    const files = Array.from(e.target.files).slice(0, 5 - reviewImages.length)
    if (!files.length) return
    setReviewImages(prev => [...prev, ...files])
    files.forEach(file => {
      const reader = new FileReader()
      reader.onloadend = () => setImagePreviews(prev => [...prev, reader.result])
      reader.readAsDataURL(file)
    })
  }

  const removeReviewImagePreview = (index) => {
    setReviewImages(prev => prev.filter((_, i) => i !== index))
    setImagePreviews(prev => prev.filter((_, i) => i !== index))
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    setReviewError('')

    if (!editingReview && !reviewForm.product_id) {
      setReviewError('Please select a product to review')
      return
    }

    setReviewSubmitting(true)
    try {
      const formData = new FormData()
      if (!editingReview) formData.append('product_id', reviewForm.product_id)
      formData.append('rating', reviewForm.rating)
      if (reviewForm.title) formData.append('title', reviewForm.title)
      if (reviewForm.comment) formData.append('comment', reviewForm.comment)
      reviewImages.forEach(file => formData.append('images', file))

      if (editingReview) {
        await reviewService.updateReview(editingReview.review_id, formData)
      } else {
        await reviewService.createReview(formData)
      }

      // Reset form
      setReviewForm({ product_id: '', rating: 5, title: '', comment: '' })
      setReviewImages([])
      setImagePreviews([])
      setEditingReview(null)
      await fetchReviewsData()
    } catch (error) {
      setReviewError(error.response?.data?.message || 'Failed to submit review')
    } finally {
      setReviewSubmitting(false)
    }
  }

  const startEditReview = (review) => {
    setEditingReview(review)
    setReviewForm({
      product_id: review.product_id,
      rating: review.rating,
      title: review.title || '',
      comment: review.comment || ''
    })
    setReviewImages([])
    setImagePreviews([])
    setReviewError('')
  }

  const cancelEditReview = () => {
    setEditingReview(null)
    setReviewForm({ product_id: '', rating: 5, title: '', comment: '' })
    setReviewImages([])
    setImagePreviews([])
  }

  const handleDeleteReview = async (reviewId) => {
    if (!(await confirmDialog('Delete this review permanently?'))) return
    try {
      await reviewService.deleteReview(reviewId)
      await fetchReviewsData()
    } catch (error) {
      console.error('Delete failed:', error)
    }
  }

  const renderStars = (rating) => {
    return [...Array(5)].map((_, i) => (
      <span key={i} className={`star ${i < rating ? 'filled' : ''}`}>★</span>
    ))
  }

  const handleLogout = async () => {
    const confirmed = await confirmDialog('Are you sure to log out?', {
      title: 'Confirm Logout',
      cancelText: 'Cancel',
      confirmText: 'Logout'
    })
    if (!confirmed) return

    logout()
    navigate('/')
  }

  const getOrderStatusBadge = (status) => {
    const statusMap = {
      'pending': { class: 'badge-warning', label: 'Pending' },
      'processing': { class: 'badge-info', label: 'Processing' },
      'shipped': { class: 'badge-primary', label: 'Shipped' },
      'delivered': { class: 'badge-success', label: 'Delivered' },
      'cancelled': { class: 'badge-danger', label: 'Cancelled' }
    }
    const statusInfo = statusMap[status] || { class: 'badge-secondary', label: status }
    return <span className={`badge ${statusInfo.class}`}>{statusInfo.label}</span>
  }

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="dashboard-page">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading your dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-container">
        {/* Sidebar */}
        <aside className="dashboard-sidebar">
          <div className="user-profile-card">
            <div className="user-avatar">
              {user?.first_name?.[0]}{user?.last_name?.[0]}
            </div>
            <h3>{user?.name || `${user?.first_name} ${user?.last_name}`}</h3>
            <p>{user?.email}</p>
          </div>
          
          <nav className="dashboard-nav">
            <button 
              className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              <span className="icon">📊</span>
              Overview
            </button>
            <button 
              className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              <span className="icon">👤</span>
              Profile Settings
            </button>
            <button 
              className={`nav-item ${activeTab === 'addresses' ? 'active' : ''}`}
              onClick={() => setActiveTab('addresses')}
            >
              <span className="icon">📍</span>
              Addresses
            </button>
            <button className="nav-item logout" onClick={handleLogout}>
              <span className="icon">🚪</span>
              Logout
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="dashboard-main">
          {activeTab === 'overview' && (
            <>
              {/* Welcome Section */}
              <div className="welcome-section">
                <h1>Welcome back, {user?.first_name || 'User'}! 👋</h1>
                <p>Here's what's happening with your account today.</p>
              </div>

              {/* Stats Cards */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon orders">📦</div>
                  <div className="stat-info">
                    <span className="stat-value">{stats.totalOrders}</span>
                    <span className="stat-label">Total Orders</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon spent">💰</div>
                  <div className="stat-info">
                    <span className="stat-value">${stats.totalSpent.toFixed(2)}</span>
                    <span className="stat-label">Total Spent</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon pending">⏳</div>
                  <div className="stat-info">
                    <span className="stat-value">{stats.pendingOrders}</span>
                    <span className="stat-label">Pending Orders</span>
                  </div>
                </div>
              </div>

              {/* Recent Orders */}
              <section className="dashboard-section">
                <div className="section-header">
                  <h2>📦 Recent Orders</h2>
                  <button className="view-all" onClick={() => setActiveTab('orders')}>
                    View All →
                  </button>
                </div>
                
                {orders.length > 0 ? (
                  <div className="orders-table">
                    <table>
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Date</th>
                          <th>Total</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map(order => (
                          <tr key={order.order_id}>
                            <td>#{order.order_id}</td>
                            <td>{formatDate(order.created_at)}</td>
                            <td>${parseFloat(order.total_amount).toFixed(2)}</td>
                            <td>{getOrderStatusBadge(order.order_status)}</td>
                            <td>
                              <Link to={`/orders/${order.order_id}`} className="btn-link">
                                View Details
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-state">
                    <span className="empty-icon">📭</span>
                    <p>No orders yet</p>
                    <Link to="/products" className="btn btn-primary">Start Shopping</Link>
                  </div>
                )}
              </section>

              {/* Quick Actions */}
              <section className="quick-actions">
                <h2>Quick Actions</h2>
                <div className="actions-grid">
                  <Link to="/products" className="action-card">
                    <span className="action-icon">🛒</span>
                    <span>Browse Products</span>
                  </Link>
                  <Link to="/cart" className="action-card">
                    <span className="action-icon">🛍️</span>
                    <span>View Cart</span>
                  </Link>
                  <button className="action-card" onClick={() => setActiveTab('profile')}>
                    <span className="action-icon">⚙️</span>
                    <span>Account Settings</span>
                  </button>
                  <Link to="/contact" className="action-card">
                    <span className="action-icon">💬</span>
                    <span>Get Support</span>
                  </Link>
                </div>
              </section>
            </>
          )}

          {activeTab === 'orders' && (
            <section className="orders-section">
              <h1>📦 My Orders</h1>
              <p className="section-description">Track and manage all your orders</p>
              
              {orders.length > 0 ? (
                <div className="orders-list">
                  {orders.map(order => (
                    <div key={order.order_id} className="order-card">
                      <div className="order-header">
                        <div>
                          <span className="order-id">Order #{order.order_id}</span>
                          <span className="order-date">{formatDate(order.created_at)}</span>
                        </div>
                        {getOrderStatusBadge(order.order_status)}
                      </div>
                      <div className="order-body">
                        <div className="order-total">
                          <span>Total:</span>
                          <strong>${parseFloat(order.total_amount).toFixed(2)}</strong>
                        </div>
                        <Link to={`/orders/${order.order_id}`} className="btn btn-outline">
                          View Details
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state large">
                  <span className="empty-icon">📭</span>
                  <h3>No orders yet</h3>
                  <p>When you place an order, it will appear here.</p>
                  <Link to="/products" className="btn btn-primary">Start Shopping</Link>
                </div>
              )}
            </section>
          )}

          {activeTab === 'profile' && (
            <section className="profile-section">
              <h1>👤 Profile Settings</h1>
              <p className="section-description">Manage your account information</p>
              
              <div className="profile-card">
                <div className="profile-info">
                  <div className="info-row">
                    <label>Name:</label>
                    <span>{user?.name || `${user?.first_name} ${user?.last_name}`}</span>
                  </div>
                  <div className="info-row">
                    <label>Email:</label>
                    <span>{user?.email}</span>
                  </div>
                  <div className="info-row">
                    <label>Phone:</label>
                    <span>{user?.phone || 'Not provided'}</span>
                  </div>
                </div>
                <Link to="/profile" className="btn btn-primary">Edit Profile</Link>
              </div>
            </section>
          )}

          {activeTab === 'addresses' && (
            <section className="addresses-section">
              <h1>📍 My Addresses</h1>
              <p className="section-description">Manage your shipping and billing addresses</p>
              
              <div className="empty-state large">
                <span className="empty-icon">📍</span>
                <h3>No addresses saved</h3>
                <p>Add an address for faster checkout.</p>
                <Link to="/profile" className="btn btn-primary">Add Address</Link>
              </div>
            </section>
          )}

          {activeTab === 'reviews' && (
            <section className="reviews-section">
              <h1>⭐ My Reviews</h1>
              <p className="section-description">Manage your product reviews</p>

              {/* ── Write / Edit Review Form ──────────────── */}
              {(eligibleProducts.length > 0 || editingReview) && (
                <div className="dash-review-form-card">
                  <h3>{editingReview ? 'Edit Review' : 'Write a Review'}</h3>

                  {reviewError && <div className="review-error">{reviewError}</div>}

                  <form onSubmit={handleReviewSubmit}>
                    {/* Product selector (only for new reviews) */}
                    {!editingReview && (
                      <div className="form-group">
                        <label>Select Product</label>
                        <select
                          value={reviewForm.product_id}
                          onChange={(e) => setReviewForm(prev => ({ ...prev, product_id: e.target.value }))}
                          required
                        >
                          <option value="">-- Choose a product you purchased --</option>
                          {eligibleProducts.map(p => (
                            <option key={p.product_id} value={p.product_id}>
                              {p.product_name} ({p.brand})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {editingReview && (
                      <div className="editing-product-info">
                        Editing review for: <strong>{editingReview.product_name}</strong>
                      </div>
                    )}

                    <div className="form-group">
                      <label>Rating</label>
                      <div className="star-rating-input">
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
                        <span className="rating-label">
                          {['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][reviewForm.rating]}
                        </span>
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Title <span className="optional">(optional)</span></label>
                      <input
                        type="text"
                        value={reviewForm.title}
                        onChange={(e) => setReviewForm(prev => ({ ...prev, title: e.target.value }))}
                        placeholder="Summarize your experience"
                        maxLength={255}
                      />
                    </div>

                    <div className="form-group">
                      <label>Your Review</label>
                      <textarea
                        value={reviewForm.comment}
                        onChange={(e) => setReviewForm(prev => ({ ...prev, comment: e.target.value }))}
                        placeholder="Share your experience..."
                        rows={4}
                      />
                    </div>

                    <div className="form-group">
                      <label>Photos <span className="optional">(up to 5)</span></label>
                      <div className="image-upload-area">
                        {imagePreviews.map((src, i) => (
                          <div key={i} className="image-preview-thumb">
                            <img src={src} alt={`Preview ${i + 1}`} />
                            <button type="button" className="remove-preview" onClick={() => removeReviewImagePreview(i)}>×</button>
                          </div>
                        ))}
                        {reviewImages.length < 5 && (
                          <label className="image-upload-btn">
                            <span>+</span>
                            <input type="file" accept="image/*" multiple onChange={handleReviewImageSelect} hidden />
                          </label>
                        )}
                      </div>
                    </div>

                    <div className="review-form-actions">
                      <button type="submit" className="btn btn-primary" disabled={reviewSubmitting}>
                        {reviewSubmitting ? 'Submitting...' : editingReview ? 'Update Review' : 'Submit Review'}
                      </button>
                      {editingReview && (
                        <button type="button" className="btn btn-outline" onClick={cancelEditReview}>Cancel</button>
                      )}
                    </div>
                  </form>
                </div>
              )}

              {eligibleProducts.length === 0 && !editingReview && myReviews.length === 0 && (
                <div className="empty-state large">
                  <span className="empty-icon">⭐</span>
                  <h3>No reviews yet</h3>
                  <p>Purchase products and come back to share your experience!</p>
                  <Link to="/products" className="btn btn-primary">Browse Products</Link>
                </div>
              )}

              {/* ── Existing Reviews ─────────────────────── */}
              {myReviews.length > 0 && (
                <div className="my-reviews-list">
                  <h3>Your Reviews ({myReviews.length})</h3>
                  {myReviews.map(review => (
                    <div key={review.review_id} className="my-review-card">
                      <div className="my-review-product">
                        <Link to={`/products/${review.product_id}`} className="my-review-product-link">
                          <img
                            src={getProductImageUrl(review)}
                            alt={review.product_name}
                            className="my-review-product-img"
                            onError={(e) => { e.currentTarget.src = FALLBACK_PRODUCT_IMAGE }}
                          />
                          <div>
                            <h4>{review.product_name}</h4>
                            <span className="my-review-brand">{review.product_brand}</span>
                          </div>
                        </Link>
                      </div>

                      <div className="my-review-content">
                        <div className="my-review-top">
                          <div className="my-review-stars">{renderStars(review.rating)}</div>
                          {review.is_verified_purchase && (
                            <span className="verified-badge">✓ Verified Purchase</span>
                          )}
                          <span className="my-review-date">
                            {new Date(review.created_at).toLocaleDateString('en-US', {
                              year: 'numeric', month: 'short', day: 'numeric'
                            })}
                          </span>
                        </div>
                        {review.title && <h4 className="my-review-title">{review.title}</h4>}
                        <p className="my-review-comment">{review.comment}</p>

                        {review.images && review.images.length > 0 && (
                          <div className="review-images">
                            {review.images.map(img => (
                              <img
                                key={img.image_id}
                                src={resolveImageUrl(img.image_url)}
                                alt="Review"
                                className="review-thumb"
                                onClick={() => setLightboxImg(resolveImageUrl(img.image_url))}
                              />
                            ))}
                          </div>
                        )}

                        <div className="my-review-actions">
                          <button className="btn btn-sm btn-outline" onClick={() => startEditReview(review)}>✏️ Edit</button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleDeleteReview(review.review_id)}>🗑 Delete</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Lightbox */}
              {lightboxImg && (
                <div className="review-lightbox" onClick={() => setLightboxImg(null)}>
                  <div className="lightbox-content" onClick={e => e.stopPropagation()}>
                    <button className="lightbox-close" onClick={() => setLightboxImg(null)}>×</button>
                    <img src={lightboxImg} alt="Review full size" />
                  </div>
                </div>
              )}
            </section>
          )}

        </main>
      </div>
    </div>
  )
}

export default Dashboard
