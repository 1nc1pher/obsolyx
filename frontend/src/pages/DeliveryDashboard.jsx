import { useEffect, useState } from 'react'
import api from '../services/api'
import './DeliveryDashboard.css'

function DeliveryDashboard() {
  const [loading, setLoading] = useState(true)
  const [assignedOrders, setAssignedOrders] = useState([])
  const [assignedReturns, setAssignedReturns] = useState([])
  const [myDeliveries, setMyDeliveries] = useState([])
  const [summary, setSummary] = useState({
    total_assigned: 0,
    in_transit: 0,
    delivered_waiting_confirmation: 0,
    completed: 0,
    earnings_delivery_fees: 0,
    earnings_commission: 0,
    earnings_completed: 0
  })
  const [busyOrderId, setBusyOrderId] = useState(null)
  const [busyReturnId, setBusyReturnId] = useState(null)
  const [error, setError] = useState('')
  const [notifications, setNotifications] = useState([])

  const fetchData = async () => {
    setLoading(true)
    setError('')
    try {
      const [availableRes, dashboardRes, returnsRes, notificationsRes] = await Promise.all([
        api.get('/orders/delivery/available'),
        api.get('/orders/delivery/my-dashboard'),
        api.get('/returns/delivery/my-assignments'),
        api.get('/notifications?limit=10')
      ])

      setAssignedOrders(Array.isArray(availableRes.data) ? availableRes.data : [])
      setAssignedReturns(Array.isArray(returnsRes.data) ? returnsRes.data : [])
      const filteredDeliveries = (Array.isArray(dashboardRes.data?.deliveries) ? dashboardRes.data.deliveries : [])
        .filter((d) => ['pending', 'processing', 'shipped'].includes(String(d.order_status || '').toLowerCase()))
      setMyDeliveries(filteredDeliveries)
      setSummary(dashboardRes.data?.summary || {})
      setNotifications(Array.isArray(notificationsRes.data?.notifications) ? notificationsRes.data.notifications : [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load delivery dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handlePickOrder = async (orderId) => {
    setBusyOrderId(orderId)
    setError('')
    try {
      await api.put(`/orders/delivery/${orderId}/pick`)
      await fetchData()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to pick this order.')
    } finally {
      setBusyOrderId(null)
    }
  }

  const handleMarkDelivered = async (orderId) => {
    setBusyOrderId(orderId)
    setError('')
    try {
      await api.put(`/orders/delivery/${orderId}/mark-delivered`)
      await fetchData()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to mark this order delivered.')
    } finally {
      setBusyOrderId(null)
    }
  }

  const handlePickReturn = async (returnId) => {
    setBusyReturnId(returnId)
    setError('')
    try {
      await api.put(`/returns/delivery/${returnId}/pick`)
      await fetchData()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to pick this return.')
    } finally {
      setBusyReturnId(null)
    }
  }

  const handleMarkReturnDelivered = async (returnId) => {
    setBusyReturnId(returnId)
    setError('')
    try {
      await api.put(`/returns/delivery/${returnId}/mark-delivered`)
      await fetchData()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to mark this return delivered.')
    } finally {
      setBusyReturnId(null)
    }
  }

  const handleMarkReplacementDelivered = async (returnId) => {
    setBusyReturnId(returnId)
    setError('')
    try {
      await api.put(`/returns/delivery/${returnId}/mark-replacement-delivered`)
      await fetchData()
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to mark replacement delivered.')
    } finally {
      setBusyReturnId(null)
    }
  }

  const formatMoney = (v) => `$${Number(v || 0).toFixed(2)}`

  return (
    <div className="delivery-page">
      <div className="container">
        <div className="delivery-header">
          <h1>Delivery Dashboard</h1>
          <p>Pick pending orders, update delivery recordings, and track your payment summary.</p>
        </div>

        {error && <div className="delivery-error">{error}</div>}

        <div className="delivery-stats">
          <div className="delivery-stat-card">
            <span className="label">Assigned</span>
            <span className="value">{summary.total_assigned || 0}</span>
          </div>
          <div className="delivery-stat-card">
            <span className="label">In Transit</span>
            <span className="value">{summary.in_transit || 0}</span>
          </div>
          <div className="delivery-stat-card">
            <span className="label">Delivered</span>
            <span className="value">{summary.delivered_waiting_confirmation || 0}</span>
          </div>
          <div className="delivery-stat-card">
            <span className="label">Completed</span>
            <span className="value">{summary.completed || 0}</span>
          </div>
          <div className="delivery-stat-card highlight">
            <span className="label">Confirmed Earnings</span>
            <span className="value">{formatMoney(summary.earnings_completed)}</span>
          </div>
          <div className="delivery-stat-card">
            <span className="label">From Delivery Fees</span>
            <span className="value">{formatMoney(summary.earnings_delivery_fees)}</span>
          </div>
          <div className="delivery-stat-card">
            <span className="label">From Admin Commission</span>
            <span className="value">{formatMoney(summary.earnings_commission)}</span>
          </div>
        </div>

        <section className="delivery-section">
          <h2>Assigned Orders (Pending)</h2>
          {loading ? (
            <p>Loading...</p>
          ) : assignedOrders.length === 0 ? (
            <p className="muted">No pending orders are currently assigned to you.</p>
          ) : (
            <div className="delivery-grid">
              {assignedOrders.map(order => (
                <article key={order.order_id} className="delivery-card">
                  <h3>Order #{order.order_id}</h3>
                  <p>Tracking ID: {order.order_tracking_id || `OBS-${String(order.order_id).padStart(8, '0')}`}</p>
                  <p>{order.shipping_name || order.customer_name}</p>
                  <p>{order.street_address}, {order.city}, {order.state} {order.postal_code}</p>
                  <p>Total: {formatMoney(order.total_amount)}</p>
                  <p>Delivery Fee: {formatMoney(order.delivery_fee || 9.99)}</p>
                  <p>Admin Commission: {formatMoney(order.delivery_commission || 0)}</p>
                  <p>Potential Earnings: {formatMoney((Number(order.delivery_fee || 0) + Number(order.delivery_commission || 0)))}</p>
                  <button
                    className="btn btn-primary"
                    type="button"
                    onClick={() => handlePickOrder(order.order_id)}
                    disabled={busyOrderId === order.order_id}
                  >
                    {busyOrderId === order.order_id ? 'Picking...' : 'Pick this order'}
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="delivery-section">
          <h2>Assigned Return Pickups</h2>
          {loading ? (
            <p>Loading...</p>
          ) : assignedReturns.length === 0 ? (
            <p className="muted">No return pickups are currently assigned to you.</p>
          ) : (
            <div className="delivery-table-wrap">
              <table className="delivery-table">
                <thead>
                  <tr>
                    <th>Return</th>
                    <th>Order</th>
                    <th>Status</th>
                    <th>Buyer</th>
                    <th>Message</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {assignedReturns.map((ret) => (
                    <tr key={ret.return_id}>
                      <td>#{ret.return_id}</td>
                      <td>#{ret.order_id} ({ret.order_tracking_id || 'No tracking'})</td>
                      <td>{ret.return_status}</td>
                      <td>{ret.buyer_name || 'N/A'}</td>
                      <td>{ret.customer_message || ret.return_reason || 'No message'}</td>
                      <td>
                        {['assigned', 'requested', 'in_review'].includes(String(ret.return_status || '').toLowerCase()) ? (
                          <button
                            className="btn btn-outline btn-sm"
                            type="button"
                            onClick={() => handlePickReturn(ret.return_id)}
                            disabled={busyReturnId === ret.return_id}
                          >
                            {busyReturnId === ret.return_id ? 'Picking...' : 'Pick this return'}
                          </button>
                        ) : String(ret.return_status || '').toLowerCase() === 'pickup_in_progress' ? (
                          <button
                            className="btn btn-primary btn-sm"
                            type="button"
                            onClick={() => handleMarkReturnDelivered(ret.return_id)}
                            disabled={busyReturnId === ret.return_id}
                          >
                            {busyReturnId === ret.return_id ? 'Updating...' : 'Mark Delivered to Admin'}
                          </button>
                        ) : String(ret.return_status || '').toLowerCase() === 'replacement_assigned' ? (
                          <button
                            className="btn btn-outline btn-sm"
                            type="button"
                            onClick={() => handlePickReturn(ret.return_id)}
                            disabled={busyReturnId === ret.return_id}
                          >
                            {busyReturnId === ret.return_id ? 'Picking...' : 'Pick Replacement Delivery'}
                          </button>
                        ) : String(ret.return_status || '').toLowerCase() === 'replacement_pickup_in_progress' ? (
                          <button
                            className="btn btn-primary btn-sm"
                            type="button"
                            onClick={() => handleMarkReplacementDelivered(ret.return_id)}
                            disabled={busyReturnId === ret.return_id}
                          >
                            {busyReturnId === ret.return_id ? 'Updating...' : 'Mark Replacement Delivered'}
                          </button>
                        ) : (
                          <span className="muted">No action</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="delivery-section">
          <h2>My Delivery Records</h2>
          {loading ? (
            <p>Loading...</p>
          ) : myDeliveries.length === 0 ? (
            <p className="muted">You have no assigned deliveries yet.</p>
          ) : (
            <div className="delivery-table-wrap">
              <table className="delivery-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Tracking</th>
                    <th>Customer</th>
                    <th>Address</th>
                    <th>Status</th>
                    <th>Earnings</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {myDeliveries.map(order => (
                    <tr key={order.order_id}>
                      <td>#{order.order_id}</td>
                      <td>{order.order_tracking_id || `OBS-${String(order.order_id).padStart(8, '0')}`}</td>
                      <td>{order.customer_name || order.shipping_name || 'N/A'}</td>
                      <td>{order.street_address}, {order.city}</td>
                      <td>{order.order_status}</td>
                      <td>
                        {formatMoney(order.delivery_total_earnings)}
                        <div className="muted">Fee {formatMoney(order.delivery_fee)} + Commission {formatMoney(order.delivery_commission)}</div>
                      </td>
                      <td>
                        {order.order_status === 'shipped' ? (
                          <button
                            className="btn btn-outline btn-sm"
                            type="button"
                            onClick={() => handleMarkDelivered(order.order_id)}
                            disabled={busyOrderId === order.order_id}
                          >
                            {busyOrderId === order.order_id ? 'Updating...' : 'Mark Delivered'}
                          </button>
                        ) : (
                          <span className="muted">No action</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="delivery-section">
          <h2>Notifications</h2>
          {notifications.length === 0 ? (
            <p className="muted">No recent notifications yet.</p>
          ) : (
            <div className="delivery-table-wrap">
              <table className="delivery-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Message</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {notifications.map((note) => (
                    <tr key={note.notification_id}>
                      <td>{note.title}</td>
                      <td>{note.message || 'No details'}</td>
                      <td>{new Date(note.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default DeliveryDashboard
