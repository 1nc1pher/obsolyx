import { useState, useEffect, useContext } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import api from '../services/api'
import './Invoice.css'

function Invoice() {
  const { id } = useParams()
  const { user } = useContext(AuthContext)
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }
    fetchOrder()
  }, [id, user, navigate])

  const fetchOrder = async () => {
    try {
      const response = await api.get(`/orders/${id}`)
      setOrder(response.data)
    } catch (error) {
      console.error('Error fetching order:', error)
    } finally {
      setLoading(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  if (loading) {
    return (
      <div className="invoice-page">
        <div className="container">
          <div className="loading">Loading invoice...</div>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="invoice-page">
        <div className="container">
          <div className="error-message">
            <h2>Order Not Found</h2>
            <Link to="/orders" className="btn btn-primary">View All Orders</Link>
          </div>
        </div>
      </div>
    )
  }

  const items = order.items || []

  return (
    <div className="invoice-page">
      <div className="container">
        <div className="invoice-actions no-print">
          <button onClick={handlePrint} className="btn btn-outline">
            🖨️ Print Invoice
          </button>
          <Link to="/orders" className="btn btn-primary">
            View All Orders
          </Link>
        </div>

        <div className="invoice">
          {/* Invoice Header */}
          <div className="invoice-header">
            <div className="company-info">
              <h1>Obsolyx</h1>
              <p>Premium PC Parts & Components</p>
              <p>123 Tech Street, Silicon Valley, CA 94000</p>
              <p>Email: support@obsolyx.com | Phone: (555) 123-4567</p>
            </div>
            <div className="invoice-meta">
              <h2>INVOICE</h2>
              <p><strong>Order ID:</strong> #{order.order_id}</p>
              <p><strong>Date:</strong> {new Date(order.created_at).toLocaleDateString()}</p>
              <p><strong>Status:</strong> <span className={`status-badge ${order.order_status}`}>{order.order_status}</span></p>
            </div>
          </div>

          <hr />

          {/* Billing & Shipping Info */}
          <div className="invoice-addresses">
            <div className="address-section">
              <h3>Bill To:</h3>
              <p><strong>{order.shipping_name || user.name}</strong></p>
              <p>{order.shipping_phone}</p>
              <p>{order.shipping_street}</p>
              <p>{order.shipping_city}, {order.shipping_state} {order.shipping_postal}</p>
            </div>
            <div className="address-section">
              <h3>Ship To:</h3>
              <p><strong>{order.shipping_name || user.name}</strong></p>
              <p>{order.shipping_phone}</p>
              <p>{order.shipping_street}</p>
              <p>{order.shipping_city}, {order.shipping_state} {order.shipping_postal}</p>
            </div>
          </div>

          <hr />

          {/* Order Items */}
          <div className="invoice-items">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Image</th>
                  <th>Unit Price</th>
                  <th>Quantity</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={index}>
                    <td>{item.name}</td>
                    <td>
                      <img 
                        src={item.image_url || 'https://via.placeholder.com/50x50?text=Product'} 
                        alt={item.name}
                        className="invoice-item-image"
                      />
                    </td>
                    <td>${parseFloat(item.unit_price || 0).toFixed(2)}</td>
                    <td>{item.quantity}</td>
                    <td>${parseFloat(item.total_price || 0).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Order Summary */}
          <div className="invoice-summary">
            <div className="summary-row">
              <span>Subtotal:</span>
              <span>${parseFloat(order.subtotal || 0).toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Shipping:</span>
              <span>{parseFloat(order.shipping_cost || 0) === 0 ? 'FREE' : `$${parseFloat(order.shipping_cost).toFixed(2)}`}</span>
            </div>
            <div className="summary-row">
              <span>Tax:</span>
              <span>${parseFloat(order.tax_amount || 0).toFixed(2)}</span>
            </div>
            <div className="summary-row total">
              <span><strong>Total:</strong></span>
              <span><strong>${parseFloat(order.total_amount || 0).toFixed(2)}</strong></span>
            </div>
          </div>

          {/* Payment Info */}
          <div className="invoice-footer">
            <div className="payment-info">
              <h4>Payment Method</h4>
              <p>{order.payment_method || 'Cash on Delivery'}</p>
              <p className="payment-status">Status: <span className="status-pending">Pending</span></p>
            </div>
            <div className="thank-you">
              <h3>Thank You for Your Order!</h3>
              <p>If you have any questions about this invoice, please contact our support team.</p>
              <p className="contact-info">📧 support@obsolyx.com | 📞 (555) 123-4567</p>
            </div>
          </div>

          <div className="invoice-notes">
            <h4>Terms & Conditions</h4>
            <ul>
              <li>All sales are final unless the product is defective.</li>
              <li>Returns are accepted within 30 days of purchase with original packaging.</li>
              <li>Shipping times may vary based on location.</li>
              <li>Please keep this invoice for your records.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Invoice
