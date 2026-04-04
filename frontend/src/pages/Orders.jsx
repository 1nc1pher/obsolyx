import { useState, useEffect, useContext } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import api from '../services/api'
import { FALLBACK_PRODUCT_IMAGE, getProductImageUrl } from '../utils/image'
import './Orders.css'

function Orders() {
  const { user } = useContext(AuthContext)
  const navigate = useNavigate()

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')

  const normalizeItems = (items) => {
    if (Array.isArray(items)) {
      return items.filter(Boolean)
    }
    if (typeof items === 'string') {
      try {
        const parsed = JSON.parse(items)
        return Array.isArray(parsed) ? parsed.filter(Boolean) : []
      } catch {
        return []
      }
    }
    return []
  }

  useEffect(() => {
    if (!user) {
      navigate('/login?redirect=orders')
      return
    }
    fetchOrders()
  }, [user, navigate])

  const fetchOrders = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await api.get('/orders/my-orders')
      const rawOrders = Array.isArray(response.data) ? response.data : []
      const normalizedOrders = rawOrders.map(order => ({
        ...order,
        items: normalizeItems(order.items)
      }))
      setOrders(normalizedOrders)
    } catch (error) {
      console.error('Error fetching orders:', error)
      setError(error.response?.data?.message || error.response?.data?.error || error.message || 'Failed to load orders. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const filteredOrders = orders.filter(order => {
    if (filter === 'all') return true
    return order.order_status?.toLowerCase() === filter
  })

  const getStatusIcon = (status) => {
    const icons = {
      pending: '⏳',
      processing: '⚙️',
      shipped: '🚚',
      delivered: '✅',
      completed: '🎉',
      cancelled: '❌'
    }
    return icons[status?.toLowerCase()] || '📦'
  }

  return (
    <div className="orders-page">
      <div className="container">
        <div className="orders-header">
          <div>
            <h1>My Orders</h1>
            <p>Track and manage all your orders</p>
          </div>
          <Link to="/products" className="btn btn-primary">Continue Shopping</Link>
        </div>

        {/* Filters */}
        <div className="orders-filters">
          {['all', 'pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled'].map(status => (
            <button
              key={status}
              className={`filter-btn ${filter === status ? 'active' : ''}`}
              onClick={() => setFilter(status)}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
              {status !== 'all' && (
                <span className="count">
                  {orders.filter(o => o.order_status?.toLowerCase() === status).length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Error State */}
        {error && (
          <div className="error-message" style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#dc2626',
            padding: '16px 20px',
            borderRadius: '8px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <span style={{ fontSize: '24px' }}>⚠️</span>
            <div>
              <p style={{ margin: 0, fontWeight: 600 }}>{error}</p>
              <button
                onClick={fetchOrders}
                style={{
                  marginTop: '8px',
                  padding: '6px 16px',
                  background: '#dc2626',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: 500
                }}
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* Orders List */}
        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
            <p>Loading your orders...</p>
          </div>
        ) : filteredOrders.length > 0 ? (
          <div className="orders-list">
            {filteredOrders.map(order => {
              const itemsCount = Number.parseInt(order.item_count, 10)
              const safeItemsCount = Number.isFinite(itemsCount)
                ? itemsCount
                : (Array.isArray(order.items) ? order.items.length : 0)

              return (
              <div key={order.order_id} className="order-card">
                <div className="order-card-header">
                  <div className="order-info">
                    <span className="order-number">Order #{order.order_id}</span>
                    <span className="order-date">
                      Tracking ID: {order.order_tracking_id || `OBS-${String(order.order_id).padStart(8, '0')}`}
                    </span>
                    <span className="order-date">
                      Placed on {new Date(order.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  </div>
                  <div className={`order-status ${order.order_status?.toLowerCase()}`}>
                    <span className="status-icon">{getStatusIcon(order.order_status)}</span>
                    <span>{order.order_status}</span>
                  </div>
                </div>

                <div className="order-items-preview">
                  {(Array.isArray(order.items) ? order.items : []).slice(0, 3).map((item, index) => (
                    <div key={index} className="item-preview">
                      <img 
                        src={getProductImageUrl(item)}
                        alt={item.name}
                        onError={(e) => { e.currentTarget.src = FALLBACK_PRODUCT_IMAGE }}
                      />
                    </div>
                  ))}
                  {!Array.isArray(order.items) && order.first_item_image && (
                    <div className="item-preview">
                      <img
                        src={getProductImageUrl({ first_item_image: order.first_item_image })}
                        alt={`Order ${order.order_id} item`}
                        onError={(e) => { e.currentTarget.src = FALLBACK_PRODUCT_IMAGE }}
                      />
                    </div>
                  )}
                  {safeItemsCount > 3 && (
                    <div className="item-more">
                      +{safeItemsCount - 3}
                    </div>
                  )}
                </div>

                <div className="order-card-footer">
                  <div className="order-summary">
                    <span className="items-count">{safeItemsCount} items</span>
                    {order.delivery_person_name && (
                      <span className="items-count">Delivery: {order.delivery_person_name}</span>
                    )}
                    <span className="order-total">${parseFloat(order.total_amount || 0).toFixed(2)}</span>
                  </div>
                  <div className="order-actions">
                    <Link to={`/orders/${order.order_id}`} className="btn btn-outline btn-sm">
                      View Details
                    </Link>
                    {order.order_status?.toLowerCase() === 'shipped' && (
                      <button className="btn btn-primary btn-sm">Track Order</button>
                    )}
                  </div>
                </div>
              </div>
            )})}
          </div>
        ) : (
          <div className="empty-orders">
            <div className="empty-icon">📦</div>
            <h2>No orders found</h2>
            <p>
              {filter === 'all' 
                ? "You haven't placed any orders yet. Start shopping to see your orders here!" 
                : `You don't have any ${filter} orders.`}
            </p>
            <Link to="/products" className="btn btn-primary">Start Shopping</Link>
          </div>
        )}

        {/* Order Stats */}
        {orders.length > 0 && (
          <div className="order-stats">
            <div className="stat-card">
              <span className="stat-icon">📦</span>
              <div>
                <span className="stat-value">{orders.length}</span>
                <span className="stat-label">Total Orders</span>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon">✅</span>
              <div>
                <span className="stat-value">
                  {orders.filter(o => o.order_status?.toLowerCase() === 'delivered').length}
                </span>
                <span className="stat-label">Delivered</span>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon">🚚</span>
              <div>
                <span className="stat-value">
                  {orders.filter(o => ['processing', 'shipped'].includes(o.order_status?.toLowerCase())).length}
                </span>
                <span className="stat-label">In Progress</span>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon">💰</span>
              <div>
                <span className="stat-value">
                  ${orders.reduce((sum, o) => sum + parseFloat(o.total_amount || 0), 0).toFixed(2)}
                </span>
                <span className="stat-label">Total Spent</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Orders