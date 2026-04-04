import { useState, useContext, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CartContext } from '../context/CartContext'
import { AuthContext } from '../context/AuthContext'
import { loadStripe } from '@stripe/stripe-js'
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js'
import api from '../services/api'
import { FALLBACK_PRODUCT_IMAGE, getProductImageUrl } from '../utils/image'
import './Checkout.css'

// Load Stripe once (uses the VITE_STRIPE_PUBLISHABLE_KEY env variable)
const stripePromise = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY)
  : null

/* ── Inner checkout form (must be inside <Elements>) ────────────────────── */
function CheckoutForm() {
  const { cart, cartTotal, clearCart, loading: cartLoading } = useContext(CartContext)
  const { user } = useContext(AuthContext)
  const navigate = useNavigate()
  const stripe = useStripe()
  const elements = useElements()
  
  const [step, setStep] = useState(1)
  const [addresses, setAddresses] = useState([])
  const [selectedAddress, setSelectedAddress] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery')
  const [loading, setLoading] = useState(false)
  const [orderComplete, setOrderComplete] = useState(false)
  const [orderId, setOrderId] = useState(null)
  const [cardError, setCardError] = useState('')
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

  const shipping = cartTotal > 0 ? 9.99 : 0
  const tax = cartTotal * 0.08
  const total = cartTotal + shipping + tax

  useEffect(() => {
    if (!user) {
      navigate('/login?redirect=checkout')
      return
    }
    
    // Redirect non-buyer accounts to products page
    if (user.is_admin || user.is_delivery_man) {
      alert('Only buyer accounts can place orders.')
      navigate('/products')
      return
    }
    
    // Don't redirect while cart is still loading from the server
    if (cart.length === 0 && !orderComplete && !cartLoading) {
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

  const handlePlaceOrder = async () => {
    setLoading(true)
    setCardError('')
    try {
      // Resolve address
      let addressId = selectedAddress?.address_id
      if (!addressId && shippingInfo.street && shippingInfo.city) {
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
        setLoading(false)
        return
      }

      // For credit card: confirm payment FIRST, before creating the order.
      // The stored procedure clears the cart, so we must only call it after
      // payment is confirmed.  This prevents "cart is empty" on retry.
      let stripePaymentIntentId = null
      if (paymentMethod === 'credit_card') {
        if (!stripe || !elements) {
          setCardError('Stripe has not loaded yet. Please wait and try again.')
          setLoading(false)
          return
        }
        const amountInCents = Math.round(total * 100)
        const intentRes = await api.post('/payments/create-intent', {
          amount: amountInCents,
          currency: 'usd'
        })
        const { clientSecret } = intentRes.data
        const cardElement = elements.getElement(CardElement)
        const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
          payment_method: { card: cardElement }
        })
        if (error) {
          setCardError(error.message)
          setLoading(false)
          return
        }
        if (paymentIntent.status !== 'succeeded') {
          setCardError('Payment was not successful. Please try again.')
          setLoading(false)
          return
        }
        stripePaymentIntentId = paymentIntent.id
      }

      // Payment succeeded (or COD) — now create the order (which clears the cart)
      const orderData = {
        shipping_address_id: addressId,
        billing_address_id: addressId,
        payment_method: paymentMethod === 'credit_card' ? 'credit_card' : 'cash_on_delivery',
        stripe_payment_intent_id: stripePaymentIntentId
      }
      const response = await api.post('/orders/create', orderData)
      const newOrderId = response.data.order?.order_id

      setOrderId(newOrderId)
      setOrderComplete(true)
      clearCart()
    } catch (error) {
      console.error('Error placing order:', error)
      alert(error.response?.data?.message || 'Failed to place order. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (orderComplete) {
    const handleViewOrder = () => {
      if (orderId) {
        navigate(`/orders/${orderId}`)
        return
      }
      navigate('/orders')
    }

    const handleContinueShopping = () => {
      navigate('/products')
    }

    return (
      <div className="checkout-page">
        <div className="container">
          <div className="order-success">
            <div className="success-icon">✓</div>
            <h1>Order Placed Successfully!</h1>
            <p>Thank you for your purchase. Your order #{orderId} has been placed.</p>
            <p>We'll send you a confirmation email with tracking details shortly.</p>
            <div className="success-actions">
              <button type="button" className="btn btn-primary" onClick={handleViewOrder}>View Order</button>
              <button type="button" className="btn btn-outline" onClick={handleContinueShopping}>Continue Shopping</button>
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
                  <div className="payment-methods">
                    <label className={`payment-option ${paymentMethod === 'cash_on_delivery' ? 'selected' : ''}`}>
                      <input type="radio" name="payment" value="cash_on_delivery"
                        checked={paymentMethod === 'cash_on_delivery'}
                        onChange={(e) => { setPaymentMethod(e.target.value); setCardError('') }}
                      />
                      <span>💵 Cash on Delivery</span>
                    </label>
                    {stripePromise && (
                      <label className={`payment-option ${paymentMethod === 'credit_card' ? 'selected' : ''}`}>
                        <input type="radio" name="payment" value="credit_card"
                          checked={paymentMethod === 'credit_card'}
                          onChange={(e) => { setPaymentMethod(e.target.value); setCardError('') }}
                        />
                        <span>💳 Credit / Debit Card</span>
                      </label>
                    )}
                  </div>
                  {paymentMethod === 'credit_card' && (
                    <div className="stripe-card-wrapper" style={{ marginTop: '12px', padding: '12px', border: '1px solid #ddd', borderRadius: '8px' }}>
                      <CardElement options={{
                        style: { base: { fontSize: '16px', color: '#333', '::placeholder': { color: '#aab7c4' } } }
                      }} />
                    </div>
                  )}
                  {cardError && <div className="payment-error" style={{ marginTop: '8px' }}>{cardError}</div>}
                </div>
                
                <div className="review-section">
                  <h3>Order Items</h3>
                  <div className="review-items">
                    {cart.map(item => (
                      <div key={item.product_id} className="review-item">
                        <img 
                          src={getProductImageUrl(item)}
                          alt={item.name}
                          onError={(e) => { e.currentTarget.src = FALLBACK_PRODUCT_IMAGE }}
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
                        src={getProductImageUrl(item)}
                        alt={item.name}
                        onError={(e) => { e.currentTarget.src = FALLBACK_PRODUCT_IMAGE }}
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
                  <span>${shipping.toFixed(2)}</span>
                </div>
                <div className="summary-row">
                  <span>Tax</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
              </div>
              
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

/* ── Wrapper that provides the Stripe Elements context ──────────────────── */
function Checkout() {
  if (stripePromise) {
    return (
      <Elements stripe={stripePromise}>
        <CheckoutForm />
      </Elements>
    )
  }
  // Stripe not configured — render without Elements (COD-only mode)
  return <CheckoutForm />
}

export default Checkout
