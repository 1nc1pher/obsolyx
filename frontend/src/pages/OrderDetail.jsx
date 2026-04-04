import { useState, useEffect, useContext } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import { useDialog } from '../context/DialogContext'
import { FALLBACK_PRODUCT_IMAGE, getProductImageUrl } from '../utils/image'
import api from '../services/api'
import './OrderDetail.css'

function OrderDetail() {
  const { id } = useParams()
  const { user } = useContext(AuthContext)
  const { confirmDialog } = useDialog()
  const navigate = useNavigate()
  
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelLoading, setCancelLoading] = useState(false)
  const [confirmLoading, setConfirmLoading] = useState(false)
  const [confirmReturnLoadingId, setConfirmReturnLoadingId] = useState(null)
  const [returnMessage, setReturnMessage] = useState('')
  const [returnSubmitting, setReturnSubmitting] = useState(false)
  const [orderReturns, setOrderReturns] = useState([])
  const [selectedReturnItems, setSelectedReturnItems] = useState({})

  const RETURN_WINDOW_HOURS = 72
  const openReturnStatuses = new Set([
    'requested',
    'in_review',
    'assigned',
    'pickup_in_progress',
    'delivered_to_admin',
    'replacement_pending_assignment',
    'replacement_assigned',
    'replacement_pickup_in_progress',
    'replacement_delivered'
  ])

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
      navigate('/login')
      return
    }
    fetchOrderDetails()
  }, [user, id, navigate])

  const fetchOrderDetails = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get(`/orders/${id}`)
      const rawOrder = response.data?.order || response.data
      if (!rawOrder) {
        setOrder(null)
        return
      }
      setOrder({
        ...rawOrder,
        items: normalizeItems(rawOrder.items)
      })

      try {
        const returnsRes = await api.get(`/returns/order/${id}`)
        setOrderReturns(Array.isArray(returnsRes.data) ? returnsRes.data : [])
      } catch {
        setOrderReturns([])
      }
    } catch (error) {
      console.error('Error fetching order:', error)
      setOrder(null)
      setError(error.response?.data?.message || 'Unable to load order details right now.')
    } finally {
      setLoading(false)
    }
  }

  const handleRequestReturn = async () => {
    const hasOpenReturn = orderReturns.some((ret) => openReturnStatuses.has(String(ret?.return_status || '').toLowerCase()))
    if (hasOpenReturn) {
      alert('Return already requested and pending. Please wait for admin update.')
      return
    }

    const message = returnMessage.trim()
    if (!message) {
      alert('Please write your message for admin, for example: product is rotten and please change it.')
      return
    }

    const selectedEntries = Object.entries(selectedReturnItems)
      .map(([orderItemId, quantity]) => ({
        order_item_id: Number(orderItemId),
        quantity: Number(quantity)
      }))
      .filter((entry) => Number.isFinite(entry.order_item_id) && Number.isFinite(entry.quantity) && entry.quantity > 0)

    if (selectedEntries.length === 0) {
      alert('Please select at least one product item to return.')
      return
    }

    const selectedMap = new Map(selectedEntries.map((entry) => [entry.order_item_id, entry.quantity]))

    const selectedItems = (order.items || [])
      .filter((item) => selectedMap.has(Number(item.order_item_id)))
      .map((item) => ({
        order_item_id: Number(item.order_item_id),
        quantity: Number(selectedMap.get(Number(item.order_item_id)) || 1),
        reason: message,
        condition: 'reported_rotten'
      }))

    if (selectedItems.length === 0) {
      alert('Selected return items are invalid. Please reselect and try again.')
      return
    }

    setReturnSubmitting(true)
    try {
      await api.post('/returns', {
        order_id: order.order_id,
        customer_message: message,
        return_reason: message,
        items: selectedItems
      })
      alert('Return request sent to admin successfully.')
      setReturnMessage('')
      setSelectedReturnItems({})
      fetchOrderDetails()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit return request.')
    } finally {
      setReturnSubmitting(false)
    }
  }

  const toggleReturnItemSelection = (orderItemId, maxQty) => {
    const parsedId = Number(orderItemId)
    const parsedMax = Number(maxQty || 1)
    if (!Number.isFinite(parsedId)) return

    setSelectedReturnItems((prev) => {
      if (Object.prototype.hasOwnProperty.call(prev, parsedId)) {
        const next = { ...prev }
        delete next[parsedId]
        return next
      }

      return {
        ...prev,
        [parsedId]: 1 > parsedMax ? parsedMax : 1
      }
    })
  }

  const handleReturnQuantityChange = (orderItemId, value, maxQty) => {
    const parsedId = Number(orderItemId)
    const parsedMax = Number(maxQty || 1)
    if (!Number.isFinite(parsedId)) return

    let parsedQty = Number(value)
    if (!Number.isFinite(parsedQty)) parsedQty = 1
    if (parsedQty < 1) parsedQty = 1
    if (parsedQty > parsedMax) parsedQty = parsedMax

    setSelectedReturnItems((prev) => ({
      ...prev,
      [parsedId]: parsedQty
    }))
  }

  const handleCancelOrder = async () => {
    if (!(await confirmDialog('Are you sure you want to cancel this order?'))) {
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

  const handleConfirmDelivery = async () => {
    if (!(await confirmDialog('Please confirm that you have received this order.'))) {
      return
    }
    setConfirmLoading(true)
    try {
      await api.put(`/orders/${id}/confirm-delivery`)
      alert('Thanks! Your delivery has been confirmed successfully.')
      fetchOrderDetails()
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to confirm delivery at the moment.')
    } finally {
      setConfirmLoading(false)
    }
  }

  const handleConfirmReplacement = async (returnId) => {
    if (!(await confirmDialog('Please confirm you received the replacement product and it is working correctly.'))) {
      return
    }

    setConfirmReturnLoadingId(returnId)
    try {
      await api.put(`/returns/${returnId}/confirm-replacement`)
      alert('Thanks! Your replacement confirmation was sent to admin successfully.')
      fetchOrderDetails()
    } catch (error) {
      alert(error.response?.data?.message || 'Unable to confirm replacement right now.')
    } finally {
      setConfirmReturnLoadingId(null)
    }
  }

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

  const getStatusSteps = () => {
    const steps = ['pending', 'processing', 'shipped', 'delivered', 'completed']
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
            <h2>{error ? 'Unable to Open Order Details' : 'Order Not Found'}</h2>
            <p>{error || "The order you're looking for doesn't exist."}</p>
            <Link to="/orders" className="btn btn-primary">View All Orders</Link>
          </div>
        </div>
      </div>
    )
  }

  const itemReturnStatusMap = new Map()
  orderReturns.forEach((ret) => {
    const status = String(ret?.return_status || '').toLowerCase()
    if (!openReturnStatuses.has(status)) return

    const itemIds = Array.isArray(ret?.order_item_ids)
      ? ret.order_item_ids
      : []

    itemIds.forEach((id) => {
      const parsedId = Number(id)
      if (Number.isFinite(parsedId) && !itemReturnStatusMap.has(parsedId)) {
        itemReturnStatusMap.set(parsedId, status)
      }
    })
  })

  const hasAnyOpenReturn = orderReturns.some((ret) => openReturnStatuses.has(String(ret?.return_status || '').toLowerCase()))
  const returnWindowStart = order.delivered_at || order.customer_confirmed_at || order.created_at || order.order_date
  const returnWindowStartAt = new Date(returnWindowStart)
  const hoursSinceReturnWindowStart = (Date.now() - returnWindowStartAt.getTime()) / (1000 * 60 * 60)
  const withinReturnWindow = Number.isFinite(hoursSinceReturnWindowStart) && hoursSinceReturnWindowStart <= RETURN_WINDOW_HOURS
  const canRequestReturn = ['delivered', 'completed'].includes(order.order_status?.toLowerCase()) && !hasAnyOpenReturn && withinReturnWindow

  return (
    <div className="order-detail-page">
      <div className="container">
        {/* Header */}
        <div className="order-detail-header">
          <div>
            <Link to="/orders" className="back-link">← Back to Orders</Link>
            <h1>Order #{order.order_id}</h1>
            <p className="order-date">
              Tracking ID: {order.order_tracking_id || `OBS-${String(order.order_id).padStart(8, '0')}`}
            </p>
            <p className="order-date">
              Placed on {new Date(order.created_at || order.order_date).toLocaleDateString('en-US', {
                weekday: 'long',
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

        {order.order_status?.toLowerCase() === 'delivered' && (
          <div className="order-section delivery-handover-panel" style={{ marginBottom: '20px' }}>
            <h2>Delivery Handover Confirmation</h2>
            <p>
              {order.delivery_person_name ? `${order.delivery_person_name} has` : 'Your delivery person has'} marked this order as delivered.
              Please confirm handover to the admin by clicking the tick-mark button below.
            </p>
            <button
              className="btn btn-primary"
              onClick={handleConfirmDelivery}
              disabled={confirmLoading}
            >
              {confirmLoading ? 'Confirming...' : '✔ Confirm Handover to Admin'}
            </button>
          </div>
        )}

        {order.order_status?.toLowerCase() === 'completed' && (
          <div className="order-section delivery-confirmed-panel" style={{ marginBottom: '20px' }}>
            <h2>Delivery Confirmed</h2>
            <p>✔ You confirmed handover to admin. A confirmation message has been sent to the admin dashboard and this order is now complete.</p>
          </div>
        )}

        {orderReturns.length > 0 && (
          <div className="order-section" style={{ marginBottom: '20px' }}>
            <h2>Return Updates</h2>
            <div className="return-history-list">
              {orderReturns.map((ret) => (
                <div key={ret.return_id} className="return-history-item">
                  <p><strong>Status:</strong> {ret.return_status}</p>
                  {ret.customer_message && <p><strong>Your Message:</strong> {ret.customer_message}</p>}
                  {ret.admin_message && <p><strong>Admin Reply:</strong> {ret.admin_message}</p>}
                  <p><strong>Requested:</strong> {new Date(ret.requested_at).toLocaleString()}</p>
                  {String(ret.return_status || '').toLowerCase() === 'replacement_delivered' && (
                    <div style={{ marginTop: '8px' }}>
                      <button
                        className="btn btn-primary"
                        onClick={() => handleConfirmReplacement(ret.return_id)}
                        disabled={confirmReturnLoadingId === ret.return_id}
                      >
                        {confirmReturnLoadingId === ret.return_id ? 'Confirming...' : 'Confirm Replacement Works'}
                      </button>
                    </div>
                  )}
                  {String(ret.return_status || '').toLowerCase() === 'replaced' && (
                    <p style={{ marginTop: '8px', color: '#166534', fontWeight: 600 }}>
                      Replacement confirmed by you and reported to admin.
                    </p>
                  )}
                </div>
              ))}
            </div>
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
                        src={getProductImageUrl(item)}
                        alt={item.name}
                        onError={(e) => { e.currentTarget.src = FALLBACK_PRODUCT_IMAGE }}
                      />
                    </div>
                    <div className="item-info">
                      {(order.order_status?.toLowerCase() === 'delivered' || order.order_status?.toLowerCase() === 'completed') && Number.isFinite(Number(item.order_item_id)) && (
                        (() => {
                          const itemId = Number(item.order_item_id)
                          const itemPendingStatus = itemReturnStatusMap.get(itemId)
                          if (itemPendingStatus) {
                            return (
                              <span style={{ display: 'inline-flex', marginBottom: '6px', color: '#b45309', fontWeight: 600 }}>
                                Return requested ({itemPendingStatus.replaceAll('_', ' ')})
                              </span>
                            )
                          }

                          return (
                            <label style={{ display: 'inline-flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                              <input
                                type="checkbox"
                                checked={Number(selectedReturnItems[itemId] || 0) > 0}
                                onChange={() => toggleReturnItemSelection(item.order_item_id, item.quantity)}
                              />
                              Mark this item for return
                            </label>
                          )
                        })()
                      )}
                      <Link to={`/products/${item.product_id}?tab=reviews`} className="item-name">
                        {item.name}
                      </Link>
                      <span className="item-brand">{item.brand}</span>
                      <span className="item-qty">Quantity: {item.quantity}</span>
                      {(order.order_status?.toLowerCase() === 'delivered' || order.order_status?.toLowerCase() === 'completed') && Number.isFinite(Number(item.order_item_id)) && Number(selectedReturnItems[Number(item.order_item_id)] || 0) > 0 && !itemReturnStatusMap.get(Number(item.order_item_id)) && (
                        <div className="return-qty-row">
                          <label htmlFor={`return-qty-${item.order_item_id}`} className="return-qty-label">
                            Return qty:
                          </label>
                          <input
                            id={`return-qty-${item.order_item_id}`}
                            type="number"
                            min="1"
                            max={Number(item.quantity || 1)}
                            value={Number(selectedReturnItems[Number(item.order_item_id)] || 1)}
                            onChange={(e) => handleReturnQuantityChange(item.order_item_id, e.target.value, item.quantity)}
                            className="return-qty-input"
                          />
                        </div>
                      )}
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
                  <span>${parseFloat(order.shipping_cost || 0).toFixed(2)}</span>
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
              {canRequestReturn && (
                <>
                  <textarea
                    className="return-message-input"
                    rows="3"
                    value={returnMessage}
                    onChange={(e) => setReturnMessage(e.target.value)}
                    placeholder="Write message to admin (e.g., product is rotten and please change it)"
                  />
                  <button
                    className="btn btn-outline btn-full"
                    onClick={handleRequestReturn}
                    disabled={returnSubmitting}
                  >
                    {returnSubmitting ? 'Submitting Return...' : 'Request Return'}
                  </button>
                </>
              )}
              {!canRequestReturn && order.order_status?.toLowerCase() === 'completed' && (
                <>
                  <button className="btn btn-success btn-full" disabled>
                    Delivery Confirmed
                  </button>
                </>
              )}
              {hasAnyOpenReturn && (
                <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#fffbeb', border: '1px solid #fcd34d', color: '#92400e', fontSize: '13px' }}>
                  Return requested and pending. You cannot submit another return until this one is resolved.
                </div>
              )}
              {!hasAnyOpenReturn && !withinReturnWindow && ['delivered', 'completed'].includes(order.order_status?.toLowerCase()) && (
                <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: '13px' }}>
                  Return window expired. Returns can only be requested within {RETURN_WINDOW_HOURS} hours of delivery.
                </div>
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