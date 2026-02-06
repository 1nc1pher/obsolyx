import { useState, useEffect, useContext } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import api from '../services/api'
import './Orders.css'

function Orders() {
  const { user } = useContext(AuthContext)
  const navigate = useNavigate()
  
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    if (!user) {
      navigate('/login?redirect=orders')
      return
    }
    fetchOrders()
  }, [user, navigate])

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const response = await api.get('/orders/my-orders')
      setOrders(response.data)
    } catch (error) {
      console.error('Error fetching orders:', error)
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
      cancelled: '❌'
    }
    return icons[status?.toLowerCase()] || '📦'
  }

  if (!user) return null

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
          {['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'].map(status => (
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

        {/* Orders List */}
        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
            <p>Loading your orders...</p>
          </div>
        ) : filteredOrders.length > 0 ? (
          <div className="orders-list">
            {filteredOrders.map(order => (
              <div key={order.order_id} className="order-card">
                <div className="order-card-header">
                  <div className="order-info">
                    <span className="order-number">Order #{order.order_id}</span>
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
                  {order.items?.slice(0, 3).map((item, index) => (
                    <div key={index} className="item-preview">
                      <img 
                        src={item.image_url || 'https://via.placeholder.com/80x80?text=Product'} 
                        alt={item.name} 
                      />
                    </div>
                  ))}
                  {order.items?.length > 3 && (
                    <div className="item-more">
                      +{order.items.length - 3}
                    </div>
                  )}
                </div>

                <div className="order-card-footer">
                  <div className="order-summary">
                    <span className="items-count">{order.items?.length || 0} items</span>
                    <span className="order-total">${parseFloat(order.total_amount || 0).toFixed(2)}</span>
                  </div>
                  <div className="order-actions">
                    <Link to={`/orders/${order.order_id}`} className="btn btn-outline btn-sm">
                      View Details
                    </Link>
                    {order.order_status?.toLowerCase() === 'delivered' && (
                      <button className="btn btn-sm">Reorder</button>
                    )}
                    {order.order_status?.toLowerCase() === 'shipped' && (
                      <button className="btn btn-primary btn-sm">Track Order</button>
                    )}
                  </div>
                </div>
              </div>
            ))}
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
                  ${orders.reduce((sum, o) => sum + (o.total_amount || 0), 0).toFixed(2)}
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