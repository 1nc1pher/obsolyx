import { useState, useEffect, useContext } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import api from '../services/api'
import './OrderDetail.css'

function OrderDetail() {
  const { id } = useParams()
  const { user } = useContext(AuthContext)
  const navigate = useNavigate()
  
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [cancelLoading, setCancelLoading] = useState(false)

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }
    fetchOrderDetails()
  }, [user, id, navigate])

  const fetchOrderDetails = async () => {
    setLoading(true)
    try {
      const response = await api.get(`/orders/${id}`)
      setOrder(response.data)
    } catch (error) {
      console.error('Error fetching order:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCancelOrder = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) {
      return
    }

    setCancelLoading(true)
    try {
      await api.put(`/orders/${id}/cancel`)
      alert('Order cancelled successfully')
      fetchOrderDetails() // Refresh order details
    } catch (error) {
      console.error('Error cancelling order:', error)
      alert('Failed to cancel order: ' + (error.response?.data?.message || error.message))
    } finally {
      setCancelLoading(false)
    }
  }

  const handleDownloadInvoice = () => {
    navigate(`/invoice/${id}`)
  }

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

  const getStatusSteps = () => {
    const steps = ['pending', 'processing', 'shipped', 'delivered']
    const currentIndex = steps.indexOf(order?.order_status?.toLowerCase())
    return steps.map((step, index) => ({
      name: step.charAt(0).toUpperCase() + step.slice(1),
      completed: index <= currentIndex,
      current: index === currentIndex
    }))
  }

  if (loading) {
    return (
      <div className="order-detail-page">
        <div className="container">
          <div className="loading">
            <div className="spinner"></div>
            <p>Loading order details...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="order-detail-page">
        <div className="container">
          <div className="not-found">
            <h2>Order Not Found</h2>
            <p>The order you're looking for doesn't exist.</p>
            <Link to="/orders" className="btn btn-primary">View All Orders</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="order-detail-page">
      <div className="container">
        {/* Header */}
        <div className="order-detail-header">
          <div>
            <Link to="/orders" className="back-link">← Back to Orders</Link>
            <h1>Order #{order.order_id}</h1>
            <p className="order-date">
              Placed on {new Date(order.order_date).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </p>
          </div>
          <div className={`order-status ${order.order_status?.toLowerCase()}`}>
            <span className="status-icon">{getStatusIcon(order.order_status)}</span>
            <span>{order.order_status}</span>
          </div>
        </div>

        {/* Progress Tracker */}
        {order.order_status?.toLowerCase() !== 'cancelled' && (
          <div className="order-progress">
            {getStatusSteps().map((step, index) => (
              <div key={index} className={`progress-step ${step.completed ? 'completed' : ''} ${step.current ? 'current' : ''}`}>
                <div className="step-dot"></div>
                <span className="step-name">{step.name}</span>
              </div>
            ))}
          </div>
        )}

        <div className="order-detail-layout">
          {/* Order Items */}
          <div className="order-detail-main">
            <div className="order-section">
              <h2>Order Items</h2>
              <div className="order-items-list">
                {order.items?.map((item, index) => (
                  <div key={index} className="order-item">
                    <div className="item-image">
                      <img 
                        src={item.image_url || 'https://via.placeholder.com/100x100?text=Product'} 
                        alt={item.name} 
                      />
                    </div>
                    <div className="item-info">
                      <Link to={`/products/${item.product_id}`} className="item-name">
                        {item.name}
                      </Link>
                      <span className="item-brand">{item.brand}</span>
                      <span className="item-qty">Quantity: {item.quantity}</span>
                    </div>
                    <div className="item-pricing">
                      <span className="item-unit-price">${parseFloat(item.unit_price || 0).toFixed(2)} each</span>
                      <span className="item-total">${parseFloat(item.total_price || 0).toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Shipping Info */}
            <div className="order-section">
              <h2>Shipping Information</h2>
              <div className="shipping-info">
                <p><strong>{order.shipping_name || 'Name not available'}</strong></p>
                {order.shipping_phone && <p>Phone: {order.shipping_phone}</p>}
                <p>{order.shipping_street || 'Address not available'}</p>
                <p>{order.shipping_city}{order.shipping_state ? `, ${order.shipping_state}` : ''} {order.shipping_postal}</p>
              </div>
            </div>

            {/* Payment Info */}
            <div className="order-section">
              <h2>Payment Information</h2>
              <div className="payment-info">
                <p><strong>Method:</strong> {order.payment_method || 'Credit Card'}</p>
                <p><strong>Status:</strong> 
                  <span className={`payment-status ${order.payment_status?.toLowerCase()}`}>
                    {order.payment_status || 'Paid'}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="order-detail-sidebar">
            <div className="order-summary-card">
              <h3>Order Summary</h3>
              <div className="summary-rows">
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>${parseFloat(order.subtotal || 0).toFixed(2)}</span>
                </div>
                <div className="summary-row">
                  <span>Shipping</span>
                  <span>{parseFloat(order.shipping_cost || 0) === 0 ? 'FREE' : `$${parseFloat(order.shipping_cost || 0).toFixed(2)}`}</span>
                </div>
                <div className="summary-row">
                  <span>Tax</span>
                  <span>${parseFloat(order.tax_amount || 0).toFixed(2)}</span>
                </div>
              </div>
              <div className="summary-total">
                <span>Total</span>
                <span>${parseFloat(order.total_amount || 0).toFixed(2)}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="order-actions">
              {order.order_status?.toLowerCase() === 'delivered' && (
                <>
                  <button className="btn btn-primary btn-full">Reorder</button>
                  <button className="btn btn-outline btn-full">Request Return</button>
                </>
              )}
              {order.order_status?.toLowerCase() === 'shipped' && (
                <button className="btn btn-primary btn-full">Track Package</button>
              )}
              {['pending', 'processing'].includes(order.order_status?.toLowerCase()) && (
                <button 
                  className="btn btn-outline btn-full btn-cancel"
                  onClick={handleCancelOrder}
                  disabled={cancelLoading}
                >
                  {cancelLoading ? 'Cancelling...' : 'Cancel Order'}
                </button>
              )}
              <button 
                className="btn btn-outline btn-full"
                onClick={handleDownloadInvoice}
              >
                Download Invoice
              </button>
              <Link to="/contact" className="btn btn-outline btn-full">Need Help?</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrderDetail