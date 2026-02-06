import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import api from '../services/api'
import './Navbar.css'

function Navbar() {
  const { isDarkMode, toggleTheme } = useTheme()
  const { user, isAuthenticated, logout } = useAuth()
  const { cart } = useCart()
  const navigate = useNavigate()
  
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [showResults, setShowResults] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [categories, setCategories] = useState([])
  const [showCategories, setShowCategories] = useState(false)
  
  const searchRef = useRef(null)
  const userMenuRef = useRef(null)

  useEffect(() => {
    fetchCategories()
  }, [])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowResults(false)
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchCategories = async () => {
    try {
      const response = await api.get('/categories')
      setCategories(response.data)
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

  const handleLogout = () => {
    logout()
    setShowUserMenu(false)
    navigate('/')
  }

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
            <Link to="/contact" className="top-link">Help Center</Link>
            {isAuthenticated ? (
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
                    key={category.category_id} 
                    to={`/products?category=${category.category_id}`}
                    className="category-item"
                    onClick={() => setShowCategories(false)}
                  >
                    <span>{category.category_name}</span>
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
                    <img src={product.image_url || '/placeholder.png'} alt={product.name} />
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
                      <Link to={user?.is_admin ? "/admin" : "/dashboard"} onClick={() => setShowUserMenu(false)}>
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
                      <Link to="/orders" onClick={() => setShowUserMenu(false)}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
                          <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
                        </svg>
                        My Orders
                      </Link>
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

            {/* Cart - Hidden for Admin */}
            {(!user || !user.is_admin) && (
              <Link to="/cart" className="cart-btn">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="9" cy="21" r="1"/>
                  <circle cx="20" cy="21" r="1"/>
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
                </svg>
                {cart.itemCount > 0 && (
                  <span className="cart-badge">{cart.itemCount}</span>
                )}
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* Navigation Links */}
      <div className="nav-links-bar">
        <div className="nav-links-container">
          <Link to="/products" className="nav-link">All Products</Link>
          <Link to="/products?category=1" className="nav-link">CPUs</Link>
          <Link to="/products?category=2" className="nav-link">Graphics Cards</Link>
          <Link to="/products?category=3" className="nav-link">Motherboards</Link>
          <Link to="/products?category=4" className="nav-link">Memory</Link>
          <Link to="/products?category=5" className="nav-link">Storage</Link>
          <Link to="/about" className="nav-link">About Us</Link>
          <Link to="/contact" className="nav-link">Contact</Link>
        </div>
      </div>
    </header>
  )
}

export default Navbar
