import { useState, useContext, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import api from '../services/api'
import './Profile.css'

function Profile() {
  const { user, logout } = useContext(AuthContext)
  const navigate = useNavigate()
  
  const [activeTab, setActiveTab] = useState('profile')
  const [addresses, setAddresses] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    phone_number: ''
  })
  
  const [newAddress, setNewAddress] = useState({
    label: '',
    street: '',
    city: '',
    zip_code: '',
    country: ''
  })
  
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }
    
    setProfileData({
      name: user.name || '',
      email: user.email || '',
      phone_number: user.phone_number || ''
    })
    
    fetchUserData()
  }, [user, navigate])

  const fetchUserData = async () => {
    setLoading(true)
    try {
      const [addressesRes, ordersRes] = await Promise.all([
        api.get('/addresses'),
        api.get('/orders')
      ])
      setAddresses(addressesRes.data)
      setOrders(ordersRes.data.slice(0, 5))
    } catch (error) {
      console.error('Error fetching user data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleProfileUpdate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put('/users/profile', profileData)
      setMessage({ type: 'success', text: 'Profile updated successfully!' })
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to update profile' })
    } finally {
      setSaving(false)
      setTimeout(() => setMessage({ type: '', text: '' }), 3000)
    }
  }

  const handleAddAddress = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/addresses', newAddress)
      setNewAddress({ label: '', street: '', city: '', zip_code: '', country: '' })
      setShowAddressForm(false)
      fetchUserData()
      setMessage({ type: 'success', text: 'Address added successfully!' })
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to add address' })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteAddress = async (addressId) => {
    if (window.confirm('Are you sure you want to delete this address?')) {
      try {
        await api.delete(`/addresses/${addressId}`)
        fetchUserData()
      } catch (error) {
        console.error('Error deleting address:', error)
      }
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  if (!user) return null

  return (
    <div className="profile-page">
      <div className="container">
        <div className="profile-layout">
          {/* Sidebar */}
          <aside className="profile-sidebar">
            <div className="user-info">
              <div className="user-avatar">
                {user.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <h3>{user.name}</h3>
              <p>{user.email}</p>
            </div>

            <nav className="profile-nav">
              <button 
                className={activeTab === 'profile' ? 'active' : ''}
                onClick={() => setActiveTab('profile')}
              >
                <span className="icon">👤</span>
                My Profile
              </button>
              <button 
                className={activeTab === 'orders' ? 'active' : ''}
                onClick={() => setActiveTab('orders')}
              >
                <span className="icon">📦</span>
                My Orders
              </button>
              <button 
                className={activeTab === 'addresses' ? 'active' : ''}
                onClick={() => setActiveTab('addresses')}
              >
                <span className="icon">📍</span>
                Addresses
              </button>
              <button 
                className={activeTab === 'wishlist' ? 'active' : ''}
                onClick={() => setActiveTab('wishlist')}
              >
                <span className="icon">♡</span>
                Wishlist
              </button>
              <button 
                className={activeTab === 'settings' ? 'active' : ''}
                onClick={() => setActiveTab('settings')}
              >
                <span className="icon">⚙️</span>
                Settings
              </button>
            </nav>

            <button className="btn-logout" onClick={handleLogout}>
              <span className="icon">🚪</span>
              Sign Out
            </button>
          </aside>

          {/* Main Content */}
          <main className="profile-content">
            {message.text && (
              <div className={`message ${message.type}`}>
                {message.text}
              </div>
            )}

            {/* Profile Tab */}
            {activeTab === 'profile' && (
              <div className="profile-section">
                <h2>My Profile</h2>
                <p className="section-desc">Manage your personal information</p>

                <form className="profile-form" onSubmit={handleProfileUpdate}>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Full Name</label>
                      <input
                        type="text"
                        value={profileData.name}
                        onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                        placeholder="Your name"
                      />
                    </div>
                    <div className="form-group">
                      <label>Email Address</label>
                      <input
                        type="email"
                        value={profileData.email}
                        onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                        placeholder="Your email"
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Phone Number</label>
                      <input
                        type="tel"
                        value={profileData.phone_number}
                        onChange={(e) => setProfileData({ ...profileData, phone_number: e.target.value })}
                        placeholder="Your phone number"
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </form>
              </div>
            )}

            {/* Orders Tab */}
            {activeTab === 'orders' && (
              <div className="profile-section">
                <div className="section-header">
                  <div>
                    <h2>My Orders</h2>
                    <p className="section-desc">Track and manage your orders</p>
                  </div>
                  <Link to="/orders" className="btn btn-outline">View All</Link>
                </div>

                {loading ? (
                  <div className="loading">Loading orders...</div>
                ) : orders.length > 0 ? (
                  <div className="orders-list">
                    {orders.map(order => (
                      <div key={order.order_id} className="order-card">
                        <div className="order-header">
                          <div>
                            <span className="order-id">Order #{order.order_id}</span>
                            <span className="order-date">
                              {new Date(order.order_date).toLocaleDateString()}
                            </span>
                          </div>
                          <span className={`order-status ${order.order_status?.toLowerCase()}`}>
                            {order.order_status}
                          </span>
                        </div>
                        <div className="order-details">
                          <span className="order-total">${parseFloat(order.total_amount || 0).toFixed(2)}</span>
                          <Link to={`/orders/${order.order_id}`} className="btn btn-sm">
                            View Details
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <span className="icon">📦</span>
                    <h3>No orders yet</h3>
                    <p>Start shopping to see your orders here</p>
                    <Link to="/products" className="btn btn-primary">Shop Now</Link>
                  </div>
                )}
              </div>
            )}

            {/* Addresses Tab */}
            {activeTab === 'addresses' && (
              <div className="profile-section">
                <div className="section-header">
                  <div>
                    <h2>My Addresses</h2>
                    <p className="section-desc">Manage your delivery addresses</p>
                  </div>
                  <button 
                    className="btn btn-primary"
                    onClick={() => setShowAddressForm(!showAddressForm)}
                  >
                    {showAddressForm ? 'Cancel' : '+ Add Address'}
                  </button>
                </div>

                {showAddressForm && (
                  <form className="address-form" onSubmit={handleAddAddress}>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Label</label>
                        <input
                          type="text"
                          value={newAddress.label}
                          onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                          placeholder="e.g., Home, Office"
                          required
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Street Address</label>
                      <input
                        type="text"
                        value={newAddress.street}
                        onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                        placeholder="Street address"
                        required
                      />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>City</label>
                        <input
                          type="text"
                          value={newAddress.city}
                          onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                          placeholder="City"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>ZIP Code</label>
                        <input
                          type="text"
                          value={newAddress.zip_code}
                          onChange={(e) => setNewAddress({ ...newAddress, zip_code: e.target.value })}
                          placeholder="ZIP code"
                          required
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Country</label>
                      <input
                        type="text"
                        value={newAddress.country}
                        onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })}
                        placeholder="Country"
                        required
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                      {saving ? 'Saving...' : 'Save Address'}
                    </button>
                  </form>
                )}

                {loading ? (
                  <div className="loading">Loading addresses...</div>
                ) : addresses.length > 0 ? (
                  <div className="addresses-grid">
                    {addresses.map(address => (
                      <div key={address.address_id} className="address-card">
                        <div className="address-label">{address.label}</div>
                        <p>{address.street}</p>
                        <p>{address.city}, {address.zip_code}</p>
                        <p>{address.country}</p>
                        <div className="address-actions">
                          <button className="btn-edit">Edit</button>
                          <button 
                            className="btn-delete"
                            onClick={() => handleDeleteAddress(address.address_id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <span className="icon">📍</span>
                    <h3>No addresses saved</h3>
                    <p>Add an address for faster checkout</p>
                  </div>
                )}
              </div>
            )}

            {/* Wishlist Tab */}
            {activeTab === 'wishlist' && (
              <div className="profile-section">
                <h2>My Wishlist</h2>
                <p className="section-desc">Products you've saved for later</p>
                
                <div className="empty-state">
                  <span className="icon">♡</span>
                  <h3>Your wishlist is empty</h3>
                  <p>Start adding products you love</p>
                  <Link to="/products" className="btn btn-primary">Browse Products</Link>
                </div>
              </div>
            )}

            {/* Settings Tab */}
            {activeTab === 'settings' && (
              <div className="profile-section">
                <h2>Settings</h2>
                <p className="section-desc">Manage your account settings</p>

                <div className="settings-group">
                  <h3>Notifications</h3>
                  <div className="setting-item">
                    <div>
                      <strong>Email Notifications</strong>
                      <p>Receive order updates and promotions</p>
                    </div>
                    <label className="toggle">
                      <input type="checkbox" defaultChecked />
                      <span className="slider"></span>
                    </label>
                  </div>
                  <div className="setting-item">
                    <div>
                      <strong>SMS Notifications</strong>
                      <p>Receive delivery updates via SMS</p>
                    </div>
                    <label className="toggle">
                      <input type="checkbox" />
                      <span className="slider"></span>
                    </label>
                  </div>
                </div>

                <div className="settings-group">
                  <h3>Security</h3>
                  <button className="btn btn-outline">Change Password</button>
                </div>

                <div className="settings-group danger">
                  <h3>Danger Zone</h3>
                  <button className="btn btn-danger">Delete Account</button>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}

export default Profile