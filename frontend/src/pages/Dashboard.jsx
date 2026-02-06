import { useState, useContext, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import api from '../services/api'
import './Dashboard.css'

function Dashboard() {
  const { user, logout, isAuthenticated } = useContext(AuthContext)
  const navigate = useNavigate()
  
  const [orders, setOrders] = useState([])
  const [recentDeals, setRecentDeals] = useState([])
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalSpent: 0,
    pendingOrders: 0,
    wishlistItems: 0
  })
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    fetchDashboardData()
  }, [isAuthenticated, navigate])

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
        pendingOrders: pendingOrders,
        wishlistItems: 0
      })

      // Fetch products for recent deals
      const productsRes = await api.get('/products').catch(() => ({ data: [] }))
      const products = productsRes.data || []
      const deals = products
        .filter(p => p.discount_percentage > 0)
        .sort((a, b) => b.discount_percentage - a.discount_percentage)
        .slice(0, 4)
      setRecentDeals(deals)

    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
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
              className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              <span className="icon">📦</span>
              My Orders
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
            <button 
              className={`nav-item ${activeTab === 'wishlist' ? 'active' : ''}`}
              onClick={() => setActiveTab('wishlist')}
            >
              <span className="icon">❤️</span>
              Wishlist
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
                <div className="stat-card">
                  <div className="stat-icon wishlist">❤️</div>
                  <div className="stat-info">
                    <span className="stat-value">{stats.wishlistItems}</span>
                    <span className="stat-label">Wishlist Items</span>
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

              {/* Top Deals for You */}
              <section className="dashboard-section">
                <div className="section-header">
                  <h2>🔥 Top Deals For You</h2>
                  <Link to="/products" className="view-all">View All Products →</Link>
                </div>
                
                <div className="deals-grid">
                  {recentDeals.map(product => (
                    <Link key={product.product_id} to={`/products/${product.product_id}`} className="deal-card">
                      <div className="deal-discount">-{product.discount_percentage}%</div>
                      <div className="deal-image">
                        <span>🖥️</span>
                      </div>
                      <div className="deal-info">
                        <h4>{product.name}</h4>
                        <p className="deal-brand">{product.brand}</p>
                        <div className="deal-prices">
                          <span className="original">${parseFloat(product.base_price).toFixed(2)}</span>
                          <span className="current">
                            ${(parseFloat(product.base_price) * (1 - product.discount_percentage / 100)).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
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

          {activeTab === 'wishlist' && (
            <section className="wishlist-section">
              <h1>❤️ My Wishlist</h1>
              <p className="section-description">Products you've saved for later</p>
              
              <div className="empty-state large">
                <span className="empty-icon">❤️</span>
                <h3>Your wishlist is empty</h3>
                <p>Start adding items you love!</p>
                <Link to="/products" className="btn btn-primary">Browse Products</Link>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}

export default Dashboard
