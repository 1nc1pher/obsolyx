import { useState, useContext, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CartContext } from '../context/CartContext'
import { AuthContext } from '../context/AuthContext'
import api from '../services/api'
import './Checkout.css'

function Checkout() {
  const { cart, cartTotal, clearCart } = useContext(CartContext)
  const { user } = useContext(AuthContext)
  const navigate = useNavigate()
  
  const [step, setStep] = useState(1)
  const [addresses, setAddresses] = useState([])
  const [selectedAddress, setSelectedAddress] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery')
  const [loading, setLoading] = useState(false)
  const [orderComplete, setOrderComplete] = useState(false)
  const [orderId, setOrderId] = useState(null)
  const [couponCode, setCouponCode] = useState('')
  const [couponApplied, setCouponApplied] = useState(false)
  const [couponDiscount, setCouponDiscount] = useState(0)
  const [couponError, setCouponError] = useState('')
  const [applyingCoupon, setApplyingCoupon] = useState(false)
  
  const [shippingInfo, setShippingInfo] = useState({
    name: '',
    email: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    zip_code: '',
    country: ''
  })

  const shipping = cartTotal >= 100 ? 0 : 9.99
  const tax = cartTotal * 0.08
  const total = cartTotal + shipping + tax - couponDiscount

  useEffect(() => {
    if (!user) {
      navigate('/login?redirect=checkout')
      return
    }
    
    // Redirect admin to products page
    if (user.is_admin) {
      alert('Admin accounts cannot place orders. Please use a regular user account.')
      navigate('/products')
      return
    }
    
    if (cart.length === 0 && !orderComplete) {
      navigate('/cart')
      return
    }
    
    fetchAddresses()
    setShippingInfo(prev => ({
      ...prev,
      name: user.name || '',
      email: user.email || '',
      phone: user.phone_number || ''
    }))
  }, [user, cart, navigate, orderComplete])

  const fetchAddresses = async () => {
    try {
      const response = await api.get('/addresses')
      setAddresses(response.data)
      if (response.data.length > 0) {
        setSelectedAddress(response.data[0])
      }
    } catch (error) {
      console.error('Error fetching addresses:', error)
    }
  }

  const handleShippingChange = (e) => {
    setShippingInfo({
      ...shippingInfo,
      [e.target.name]: e.target.value
    })
  }

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponError('Please enter a coupon code')
      return
    }
    
    setApplyingCoupon(true)
    setCouponError('')
    
    try {
      const response = await api.post('/coupons/validate', {
        code: couponCode,
        orderAmount: cartTotal
      })
      
      setCouponApplied(true)
      setCouponDiscount(response.data.discountAmount)
      setCouponError('')
    } catch (error) {
      setCouponError(error.response?.data?.message || 'Invalid coupon code')
      setCouponApplied(false)
      setCouponDiscount(0)
    } finally {
      setApplyingCoupon(false)
    }
  }

  const handleRemoveCoupon = () => {
    setCouponCode('')
    setCouponApplied(false)
    setCouponDiscount(0)
    setCouponError('')
  }

  const handlePlaceOrder = async () => {
    setLoading(true)
    try {
      // First, ensure we have an address
      let addressId = selectedAddress?.address_id
      
      if (!addressId && shippingInfo.street && shippingInfo.city) {
        // Create new address
        const addressData = {
          address_type: 'shipping',
          full_name: shippingInfo.name,
          phone: shippingInfo.phone,
          street_address: shippingInfo.street,
          city: shippingInfo.city,
          state: shippingInfo.state || 'N/A',
          postal_code: shippingInfo.zip_code,
          country: shippingInfo.country || 'United States',
          is_default: addresses.length === 0
        }
        const addressResponse = await api.post('/addresses', addressData)
        addressId = addressResponse.data.address_id
      }
      
      if (!addressId) {
        alert('Please provide a shipping address')
        return
      }
      
      const orderData = {
        shipping_address_id: addressId,
        billing_address_id: addressId,
        payment_method: paymentMethod,
        coupon_code: couponApplied ? couponCode : null
      }
      
      const response = await api.post('/orders/create', orderData)
      const newOrderId = response.data.order?.order_id
      setOrderId(newOrderId)
      setOrderComplete(true)
      clearCart()
      
      // Redirect to invoice page
      setTimeout(() => {
        navigate(`/invoice/${newOrderId}`)
      }, 2000)
    } catch (error) {
      console.error('Error placing order:', error)
      alert(error.response?.data?.message || 'Failed to place order. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (orderComplete) {
    return (
      <div className="checkout-page">
        <div className="container">
          <div className="order-success">
            <div className="success-icon">✓</div>
            <h1>Order Placed Successfully!</h1>
            <p>Thank you for your purchase. Your order #{orderId} has been placed.</p>
            <p>We'll send you a confirmation email with tracking details shortly.</p>
            <div className="success-actions">
              <Link to={`/orders/${orderId}`} className="btn btn-primary">View Order</Link>
              <Link to="/products" className="btn btn-outline">Continue Shopping</Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="checkout-page">
      <div className="container">
        <div className="checkout-header">
          <h1>Checkout</h1>
          <div className="checkout-steps">
            <div className={`step ${step >= 1 ? 'active' : ''}`}>
              <span className="step-number">1</span>
              <span className="step-label">Shipping</span>
            </div>
            <div className="step-line"></div>
            <div className={`step ${step >= 2 ? 'active' : ''}`}>
              <span className="step-number">2</span>
              <span className="step-label">Review</span>
            </div>
          </div>
        </div>

        <div className="checkout-layout">
          {/* Main Content */}
          <div className="checkout-main">
            {/* Step 1: Shipping */}
            {step === 1 && (
              <div className="checkout-section">
                <h2>Shipping Information</h2>
                
                {addresses.length > 0 && (
                  <div className="saved-addresses">
                    <h3>Saved Addresses</h3>
                    <div className="address-options">
                      {addresses.map(address => (
                        <label 
                          key={address.address_id} 
                          className={`address-option ${selectedAddress?.address_id === address.address_id ? 'selected' : ''}`}
                        >
                          <input
                            type="radio"
                            name="address"
                            checked={selectedAddress?.address_id === address.address_id}
                            onChange={() => setSelectedAddress(address)}
                          />
                          <div className="address-content">
                            <span className="address-label">{address.label}</span>
                            <p>{address.street}</p>
                            <p>{address.city}, {address.zip_code}</p>
                            <p>{address.country}</p>
                          </div>
                        </label>
                      ))}
                      <label 
                        className={`address-option new-address ${!selectedAddress ? 'selected' : ''}`}
                        onClick={() => setSelectedAddress(null)}
                      >
                        <input
                          type="radio"
                          name="address"
                          checked={!selectedAddress}
                          onChange={() => setSelectedAddress(null)}
                        />
                        <div className="address-content">
                          <span className="address-label">+ New Address</span>
                        </div>
                      </label>
                    </div>
                  </div>
                )}
                
                {(!selectedAddress || addresses.length === 0) && (
                  <form className="shipping-form">
                    <div className="form-row">
                      <div className="form-group">
                        <label>Full Name</label>
                        <input
                          type="text"
                          name="name"
                          value={shippingInfo.name}
                          onChange={handleShippingChange}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Email</label>
                        <input
                          type="email"
                          name="email"
                          value={shippingInfo.email}
                          onChange={handleShippingChange}
                          required
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Phone Number</label>
                      <input
                        type="tel"
                        name="phone"
                        value={shippingInfo.phone}
                        onChange={handleShippingChange}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Street Address</label>
                      <input
                        type="text"
                        name="street"
                        value={shippingInfo.street}
                        onChange={handleShippingChange}
                        required
                      />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>City</label>
                        <input
                          type="text"
                          name="city"
                          value={shippingInfo.city}
                          onChange={handleShippingChange}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>State/Province</label>
                        <input
                          type="text"
                          name="state"
                          value={shippingInfo.state}
                          onChange={handleShippingChange}
                          required
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>ZIP Code</label>
                        <input
                          type="text"
                          name="zip_code"
                          value={shippingInfo.zip_code}
                          onChange={handleShippingChange}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Country</label>
                        <input
                          type="text"
                          name="country"
                          value={shippingInfo.country}
                          onChange={handleShippingChange}
                          placeholder="United States"
                        />
                      </div>
                    </div>
                  </form>
                )}
                
                <button className="btn btn-primary btn-next" onClick={() => setStep(2)}>
                  Continue to Review
                </button>
              </div>
            )}

            {/* Step 2: Review */}
            {step === 2 && (
              <div className="checkout-section">
                <h2>Review Your Order</h2>
                
                <div className="review-section">
                  <h3>Shipping Address</h3>
                  {selectedAddress ? (
                    <p>
                      {selectedAddress.full_name}<br />
                      {selectedAddress.street_address}<br />
                      {selectedAddress.city}, {selectedAddress.state} {selectedAddress.postal_code}<br />
                      {selectedAddress.country}
                    </p>
                  ) : (
                    <p>
                      {shippingInfo.name}<br />
                      {shippingInfo.street}<br />
                      {shippingInfo.city}, {shippingInfo.state} {shippingInfo.zip_code}<br />
                      {shippingInfo.country || 'United States'}
                    </p>
                  )}
                  <button className="btn-edit" onClick={() => setStep(1)}>Edit</button>
                </div>
                
                <div className="review-section">
                  <h3>Payment Method</h3>
                  <p>
                    <strong>💵 Cash on Delivery</strong><br />
                    Pay with cash when your order is delivered
                  </p>
                </div>
                
                <div className="review-section">
                  <h3>Order Items</h3>
                  <div className="review-items">
                    {cart.map(item => (
                      <div key={item.product_id} className="review-item">
                        <img 
                          src={item.image_url || 'https://via.placeholder.com/60x60?text=Product'} 
                          alt={item.name} 
                        />
                        <div className="review-item-info">
                          <span className="name">{item.name}</span>
                          <span className="qty">Qty: {item.quantity}</span>
                        </div>
                        <span className="price">${(parseFloat(item.base_price) * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="step-buttons">
                  <button className="btn btn-outline" onClick={() => setStep(1)}>
                    ← Back
                  </button>
                  <button 
                    className="btn btn-primary btn-place-order" 
                    onClick={handlePlaceOrder}
                    disabled={loading}
                  >
                    {loading ? 'Processing...' : `Place Order - $${total.toFixed(2)}`}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <div className="checkout-sidebar">
            <div className="order-summary-card">
              <h3>Order Summary</h3>
              
              <div className="summary-items">
                {cart.map(item => (
                  <div key={item.product_id} className="summary-item">
                    <div className="item-image">
                      <img 
                        src={item.image_url || 'https://via.placeholder.com/60x60?text=Product'} 
                        alt={item.name} 
                      />
                      <span className="item-qty">{item.quantity}</span>
                    </div>
                    <div className="item-details">
                      <span className="item-name">{item.name}</span>
                      <span className="item-price">${(parseFloat(item.base_price) * item.quantity).toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="summary-rows">
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>${cartTotal.toFixed(2)}</span>
                </div>
                <div className="summary-row">
                  <span>Shipping</span>
                  <span>{shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`}</span>
                </div>
                <div className="summary-row">
                  <span>Tax</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
                {couponApplied && (
                  <div className="summary-row coupon-discount">
                    <span>Coupon Discount</span>
                    <span className="discount-amount">-${couponDiscount.toFixed(2)}</span>
                  </div>
                )}
              </div>
              
              <div className="coupon-section">
                <input
                  type="text"
                  placeholder="Enter coupon code"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  disabled={couponApplied}
                />
                {!couponApplied ? (
                  <button 
                    className="btn-apply-coupon" 
                    onClick={handleApplyCoupon}
                    disabled={applyingCoupon}
                  >
                    {applyingCoupon ? 'Applying...' : 'Apply'}
                  </button>
                ) : (
                  <button className="btn-remove-coupon" onClick={handleRemoveCoupon}>
                    Remove
                  </button>
                )}
              </div>
              {couponError && <div className="coupon-error">{couponError}</div>}
              {couponApplied && <div className="coupon-success">✓ Coupon applied successfully!</div>}
              
              <div className="summary-total">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
              
              <div className="secure-badge">
                <span className="icon">🔒</span>
                <span>Secure SSL Encryption</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Checkout
