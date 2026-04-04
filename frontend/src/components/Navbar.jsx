import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useDialog } from '../context/DialogContext'
import { FALLBACK_PRODUCT_IMAGE, getProductImageUrl } from '../utils/image'
import api from '../services/api'
import './Navbar.css'

const getCategoryPriority = (name) => {
  const key = String(name || '').toLowerCase()

  if (/cpu|processor/.test(key)) return 1
  if (/motherboard/.test(key)) return 2
  if (/memory|\bram\b/.test(key)) return 3
  if (/graphics|gpu|video\s*card/.test(key)) return 4
  if (/storage|ssd|hdd|nvme/.test(key)) return 5
  if (/power|psu/.test(key)) return 6
  if (/cooling|fan|liquid/.test(key)) return 7
  if (/case|chassis/.test(key)) return 8
  if (/monitor|display/.test(key)) return 9
  if (/peripheral|keyboard|mouse|headset/.test(key)) return 10

  return 50
}

function Navbar() {
  const { isDarkMode, toggleTheme } = useTheme()
  const { user, isAuthenticated, logout } = useAuth()
  const { confirmDialog } = useDialog()
  const { itemCount: cartItemCount } = useCart()
  const { itemCount: wishlistItemCount } = useWishlist()
  const navigate = useNavigate()
  
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [showResults, setShowResults] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [categories, setCategories] = useState([])
  const [showCategories, setShowCategories] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [showNotificationMenu, setShowNotificationMenu] = useState(false)
  const [cartFlyer, setCartFlyer] = useState(null)
  const [cartPulse, setCartPulse] = useState(false)

  const getCategoryId = (category) => category?.category_id || category?.id
  const getCategoryName = (category) => String(category?.category_name || category?.name || '').trim()

  const formatTopNavCategoryLabel = (rawName) => {
    const name = String(rawName || '').trim()
    const lower = name.toLowerCase()

    if (lower === 'graphics cards' || lower === 'graphic cards') return 'GPUs'
    if (lower === 'processors' || lower === 'processor') return 'CPUs'
    if (lower === 'power supplies' || lower === 'power supply') return 'PSUs'
    if (lower === 'solid state drives') return 'SSDs'
    if (lower === 'hard disk drives') return 'HDDs'

    return name
  }
  
  const searchRef = useRef(null)
  const userMenuRef = useRef(null)
  const notificationsRef = useRef(null)
  const cartBtnRef = useRef(null)
  const clearFlyerTimerRef = useRef(null)
  const clearPulseTimerRef = useRef(null)

  useEffect(() => {
    fetchCategories()
  }, [])

  useEffect(() => {
    const handleFirstCartAdd = (event) => {
      const cartRect = cartBtnRef.current?.getBoundingClientRect()
      if (!cartRect) return

      const sourceRect = event?.detail?.sourceRect
      const sourceCenterX = sourceRect ? sourceRect.left + (sourceRect.width / 2) : window.innerWidth * 0.5
      const sourceCenterY = sourceRect ? sourceRect.top + (sourceRect.height / 2) : window.innerHeight * 0.55
      const cartCenterX = cartRect.left + (cartRect.width / 2)
      const cartCenterY = cartRect.top + (cartRect.height / 2)

      const deltaX = cartCenterX - sourceCenterX
      const deltaY = cartCenterY - sourceCenterY

      setCartFlyer({
        left: sourceCenterX,
        top: sourceCenterY,
        deltaX,
        deltaY,
        key: Date.now()
      })

      if (clearFlyerTimerRef.current) clearTimeout(clearFlyerTimerRef.current)
      if (clearPulseTimerRef.current) clearTimeout(clearPulseTimerRef.current)

      clearFlyerTimerRef.current = setTimeout(() => {
        setCartFlyer(null)
        setCartPulse(true)
        clearPulseTimerRef.current = setTimeout(() => setCartPulse(false), 420)
      }, 760)
    }

    window.addEventListener('obsolyx:first-cart-add', handleFirstCartAdd)

    return () => {
      window.removeEventListener('obsolyx:first-cart-add', handleFirstCartAdd)
      if (clearFlyerTimerRef.current) clearTimeout(clearFlyerTimerRef.current)
      if (clearPulseTimerRef.current) clearTimeout(clearPulseTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([])
      setUnreadCount(0)
      return
    }

    fetchNotifications()
  }, [isAuthenticated])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowResults(false)
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false)
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setShowNotificationMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchCategories = async () => {
    try {
      const response = await api.get('/categories')
      const rawCategories = Array.isArray(response.data) ? response.data : []

      // Normalize shape across endpoints and remove malformed entries.
      const normalized = rawCategories
        .map((category) => {
          const id = Number(category?.category_id ?? category?.id)
          const name = String(category?.category_name || category?.name || '').trim()
          const productCount = Number(category?.product_count || 0)

          if (!Number.isFinite(id) || !name) return null

          return {
            ...category,
            category_id: id,
            category_name: name,
            product_count: Number.isFinite(productCount) ? productCount : 0
          }
        })
        .filter(Boolean)

      // Deduplicate by category id to avoid unpredictable link reuse.
      const deduped = Array.from(new Map(normalized.map((category) => [category.category_id, category])).values())

      setCategories(deduped)
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const handleSearch = async (e) => {
    const query = e.target.value
    setSearchQuery(query)
    
    if (query.length > 2) {
      try {
        const response = await api.get(`/products/search?q=${query}`)
        setSearchResults(response.data)
        setShowResults(true)
      } catch (error) {
        console.error('Error searching:', error)
      }
    } else {
      setSearchResults([])
      setShowResults(false)
    }
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery)}`)
      setShowResults(false)
    }
  }

  const handleLogout = async () => {
    const confirmed = await confirmDialog('Are you sure to log out?', {
      title: 'Confirm Logout',
      cancelText: 'Cancel',
      confirmText: 'Logout'
    })
    if (!confirmed) return

    logout()
    setShowUserMenu(false)
    navigate('/')
  }

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/notifications?limit=8')
      const list = Array.isArray(response.data?.notifications) ? response.data.notifications : []
      setNotifications(list)
      setUnreadCount(list.filter((item) => !item.is_read).length)
    } catch (error) {
      console.error('Error fetching notifications:', error)
      setNotifications([])
      setUnreadCount(0)
    }
  }

  const markNotificationAsRead = async (notificationId) => {
    try {
      await api.put(`/notifications/${notificationId}/read`)
      setNotifications((prev) =>
        prev.map((item) =>
          item.notification_id === notificationId ? { ...item, is_read: true } : item
        )
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }

  const markAllNotificationsAsRead = async () => {
    try {
      await api.put('/notifications/read-all')
      setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })))
      setUnreadCount(0)
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
    }
  }

  const formatNotificationTime = (dateValue) => {
    if (!dateValue) return ''
    const date = new Date(dateValue)
    if (Number.isNaN(date.getTime())) return ''
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    })
  }

  const getDashboardPath = () => {
    if (user?.is_delivery_man) return '/delivery-dashboard'
    if (user?.is_admin) return '/admin'
    return '/dashboard'
  }

  const topNavCategories = categories
    .filter((category) => Number(category?.product_count || 0) > 0)
    .map((category) => ({
      id: getCategoryId(category),
      name: getCategoryName(category),
      productCount: Number(category?.product_count || 0)
    }))
    .filter((category) => category.id && category.name)
    .sort((a, b) => {
      const priorityDelta = getCategoryPriority(a.name) - getCategoryPriority(b.name)
      if (priorityDelta !== 0) return priorityDelta

      const countDelta = b.productCount - a.productCount
      if (countDelta !== 0) return countDelta

      return a.name.localeCompare(b.name)
    })

  return (
    <header className="header">
      {/* Top Bar */}
      <div className="top-bar">
        <div className="top-bar-container">
          <div className="top-bar-left">
            <span className="welcome-text">Welcome to Obsolyx - Your PC Parts Destination</span>
          </div>
          <div className="top-bar-right">
            <button className="theme-toggle" onClick={toggleTheme} title={isDarkMode ? 'Light Mode' : 'Dark Mode'}>
              {isDarkMode ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="5"/>
                  <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                </svg>
              )}
            </button>
            {isAuthenticated && !user?.is_admin && !user?.is_delivery_man ? (
              <Link to="/contact" className="top-link">Help Center</Link>
            ) : null}
            {isAuthenticated && !user?.is_admin && !user?.is_delivery_man ? (
              <Link to="/orders" className="top-link">Track Order</Link>
            ) : null}
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <nav className="navbar">
        <div className="nav-container">
          <Link to="/" className="nav-logo">
            <span className="logo-icon">⚡</span>
            <span className="logo-text">Obsolyx</span>
          </Link>

          {/* Categories Dropdown */}
          <div className="categories-dropdown" 
               onMouseEnter={() => setShowCategories(true)}
               onMouseLeave={() => setShowCategories(false)}>
            <button className="categories-btn">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6"/>
                <line x1="3" y1="12" x2="21" y2="12"/>
                <line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
              All Categories
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>
            {showCategories && (
              <div className="categories-menu">
                {categories.map(category => (
                  <Link 
                    key={getCategoryId(category)} 
                    to={`/products?category=${getCategoryId(category)}`}
                    className="category-item"
                    onClick={() => setShowCategories(false)}
                  >
                    <span>{getCategoryName(category)}</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="9 18 15 12 9 6"/>
                    </svg>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Search Bar */}
          <div className="search-container" ref={searchRef}>
            <form onSubmit={handleSearchSubmit} className="search-form">
              <input
                type="text"
                placeholder="Search for PC parts, components, brands..."
                value={searchQuery}
                onChange={handleSearch}
                className="search-input"
              />
              <button type="submit" className="search-btn">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                Search
              </button>
            </form>
            {showResults && searchResults.length > 0 && (
              <div className="search-results">
                {searchResults.map(product => (
                  <Link 
                    key={product.product_id} 
                    to={`/products/${product.product_id}`}
                    className="search-result-item"
                    onClick={() => setShowResults(false)}
                  >
                    <img
                      src={getProductImageUrl(product)}
                      alt={product.name}
                      onError={(e) => { e.currentTarget.src = FALLBACK_PRODUCT_IMAGE }}
                    />
                    <div className="result-info">
                      <span className="result-name">{product.name}</span>
                      <span className="result-price">${product.base_price}</span>
                    </div>
                  </Link>
                ))}
                <Link 
                  to={`/products?search=${encodeURIComponent(searchQuery)}`}
                  className="view-all-results"
                  onClick={() => setShowResults(false)}
                >
                  View all results for "{searchQuery}"
                </Link>
              </div>
            )}
          </div>

          {/* Right Section */}
          <div className="nav-right">
            {/* User Menu */}
            <div className="user-menu-container" ref={userMenuRef}>
              {isAuthenticated ? (
                <>
                  <button 
                    className="user-btn"
                    onClick={() => setShowUserMenu(!showUserMenu)}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                      <circle cx="12" cy="7" r="4"/>
                    </svg>
                    <span className="user-name">{user?.name || 'Account'}</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </button>
                  {showUserMenu && (
                    <div className="user-dropdown">
                      {user?.is_admin && (
                        <Link to="/admin" onClick={() => setShowUserMenu(false)} className="admin-link">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                            <line x1="3" y1="9" x2="21" y2="9"/>
                            <line x1="9" y1="21" x2="9" y2="9"/>
                          </svg>
                          Admin Dashboard
                        </Link>
                      )}
                      <Link to={getDashboardPath()} onClick={() => setShowUserMenu(false)}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="3" width="7" height="7"/>
                          <rect x="14" y="3" width="7" height="7"/>
                          <rect x="14" y="14" width="7" height="7"/>
                          <rect x="3" y="14" width="7" height="7"/>
                        </svg>
                        Dashboard
                      </Link>
                      <Link to="/profile" onClick={() => setShowUserMenu(false)}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                          <circle cx="12" cy="7" r="4"/>
                        </svg>
                        My Profile
                      </Link>
                      {!user?.is_admin && !user?.is_delivery_man && (
                        <Link to="/orders" onClick={() => setShowUserMenu(false)}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
                            <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
                          </svg>
                          My Orders
                        </Link>
                      )}
                      <button onClick={handleLogout} className="logout-btn">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                          <polyline points="16 17 21 12 16 7"/>
                          <line x1="21" y1="12" x2="9" y2="12"/>
                        </svg>
                        Logout
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="auth-links">
                  <Link to="/login" className="auth-link">Sign In</Link>
                  <Link to="/register" className="auth-link register-btn">Create Account</Link>
                </div>
              )}
            </div>

            {isAuthenticated && (
              <div className="action-icons">
                <div className="notifications-container" ref={notificationsRef}>
                  <button
                    className="notifications-btn"
                    onClick={() => {
                      setShowNotificationMenu((prev) => !prev)
                      setShowUserMenu(false)
                    }}
                    title="Notifications"
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/>
                      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                    </svg>
                    {unreadCount > 0 && <span className="notifications-badge">{unreadCount}</span>}
                  </button>

                  {showNotificationMenu && (
                    <div className="notifications-dropdown">
                      <div className="notifications-header">
                        <h4>Notifications</h4>
                        {unreadCount > 0 && (
                          <button className="mark-all-btn" onClick={markAllNotificationsAsRead}>
                            Mark all read
                          </button>
                        )}
                      </div>

                      {notifications.length > 0 ? (
                        <div className="notifications-list">
                          {notifications.map((item) => (
                            <button
                              key={item.notification_id}
                              className={`notification-item${item.is_read ? '' : ' unread'}`}
                              onClick={() => {
                                if (!item.is_read) {
                                  markNotificationAsRead(item.notification_id)
                                }
                                setShowNotificationMenu(false)
                              }}
                            >
                              <div className="notification-title">{item.title || 'Notification'}</div>
                              <div className="notification-message">{item.message || 'No details available'}</div>
                              <div className="notification-time">{formatNotificationTime(item.created_at)}</div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="notifications-empty">No notifications yet.</div>
                      )}
                    </div>
                  )}
                </div>

                {/* Wishlist - Buyer only (between notifications and cart) */}
                {(user && !user.is_admin && !user.is_delivery_man) && (
                  <Link to="/wishlist" className="nav-wishlist-btn" title="Wishlist">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/>
                    </svg>
                    {wishlistItemCount > 0 && (
                      <span className="nav-wishlist-badge">{wishlistItemCount}</span>
                    )}
                  </Link>
                )}

                {/* Cart - Buyer only */}
                {(user && !user.is_admin && !user.is_delivery_man) && (
                  <Link to="/cart" className={`cart-btn${cartPulse ? ' fly-target' : ''}`} ref={cartBtnRef}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="9" cy="21" r="1"/>
                      <circle cx="20" cy="21" r="1"/>
                      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
                    </svg>
                    {cartItemCount > 0 && (
                      <span className="cart-badge">{cartItemCount}</span>
                    )}
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </nav>

      {cartFlyer && (
        <div
          key={cartFlyer.key}
          className="cart-flyer"
          style={{
            left: `${cartFlyer.left}px`,
            top: `${cartFlyer.top}px`,
            '--fly-x': `${cartFlyer.deltaX}px`,
            '--fly-y': `${cartFlyer.deltaY}px`
          }}
          aria-hidden="true"
        >
          <span className="cart-flyer-icon">🛒</span>
        </div>
      )}

      {/* Navigation Links */}
      <div className="nav-links-bar">
        <div className="nav-links-container">
          <Link to="/products" className="nav-link utility-link">All Products</Link>
          {topNavCategories.map((category) => (
            <Link
              key={category.id}
              to={`/products?category=${category.id}`}
              className="nav-link category-link"
              title={category.name}
            >
              {formatTopNavCategoryLabel(category.name)}
            </Link>
          ))}
          <Link to="/about" className="nav-link utility-link">About Us</Link>
          <Link to="/contact" className="nav-link utility-link">Contact</Link>
        </div>
      </div>
    </header>
  )
}

export default Navbar
