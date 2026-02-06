import { useContext, useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CartContext } from '../context/CartContext'
import { AuthContext } from '../context/AuthContext'
import './Cart.css'

function Cart() {
  const { cart, updateQuantity, removeFromCart, clearCart, cartTotal } = useContext(CartContext)
  const { user } = useContext(AuthContext)
  const navigate = useNavigate()
  const [couponCode, setCouponCode] = useState('')
  const [couponApplied, setCouponApplied] = useState(false)

  // Redirect admin to products page
  useEffect(() => {
    if (user && user.is_admin) {
      alert('Admin accounts cannot access the shopping cart. Please use a regular user account.')
      navigate('/products')
    }
  }, [user, navigate])

  const shipping = cartTotal >= 100 ? 0 : 9.99
  const tax = cartTotal * 0.08
  const discount = couponApplied ? cartTotal * 0.1 : 0
  const total = cartTotal + shipping + tax - discount

  const handleQuantityChange = (cartItemId, newQuantity) => {
    if (newQuantity >= 1) {
      updateQuantity(cartItemId, newQuantity)
    }
  }

  const handleApplyCoupon = () => {
    if (couponCode.toLowerCase() === 'save10') {
      setCouponApplied(true)
    }
  }

  const handleCheckout = () => {
    if (!user) {
      navigate('/login?redirect=checkout')
    } else {
      navigate('/checkout')
    }
  }

  if (cart.length === 0) {
    return (
      <div className="cart-page">
        <div className="container">
          <div className="empty-cart">
            <div className="empty-cart-icon">🛒</div>
            <h2>Your Cart is Empty</h2>
            <p>Looks like you haven't added anything to your cart yet.</p>
            <Link to="/products" className="btn btn-primary">Start Shopping</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="cart-page">
      <div className="container">
        <div className="cart-header">
          <h1>Shopping Cart</h1>
          <span className="cart-count">{cart.length} item{cart.length !== 1 ? 's' : ''}</span>
        </div>

        <div className="cart-layout">
          {/* Cart Items */}
          <div className="cart-items">
            <div className="cart-items-header">
              <span className="col-product">Product</span>
              <span className="col-price">Price</span>
              <span className="col-quantity">Quantity</span>
              <span className="col-total">Total</span>
              <span className="col-action"></span>
            </div>

            {cart.map(item => (
              <div key={item.cart_item_id || item.product_id} className="cart-item">
                <div className="cart-item-product">
                  <Link to={`/products/${item.product_id}`} className="cart-item-image">
                    <img 
                      src={item.image_url || 'https://via.placeholder.com/120x120?text=Product'} 
                      alt={item.name} 
                    />
                  </Link>
                  <div className="cart-item-info">
                    <Link to={`/products/${item.product_id}`} className="cart-item-name">
                      {item.name}
                    </Link>
                    <span className="cart-item-brand">{item.brand}</span>
                    {item.stock_quantity <= 5 && (
                      <span className="cart-item-stock">Only {item.stock_quantity} left</span>
                    )}
                  </div>
                </div>

                <div className="cart-item-price">
                  ${parseFloat(item.base_price).toFixed(2)}
                </div>

                <div className="cart-item-quantity">
                  <button 
                    onClick={() => handleQuantityChange(item.cart_item_id || item.product_id, item.quantity - 1)}
                    disabled={item.quantity <= 1}
                  >
                    −
                  </button>
                  <input 
                    type="number" 
                    value={item.quantity}
                    onChange={(e) => handleQuantityChange(item.cart_item_id || item.product_id, parseInt(e.target.value) || 1)}
                    min="1"
                  />
                  <button 
                    onClick={() => handleQuantityChange(item.cart_item_id || item.product_id, item.quantity + 1)}
                    disabled={item.quantity >= item.stock_quantity}
                  >
                    +
                  </button>
                </div>

                <div className="cart-item-total">
                  ${(parseFloat(item.base_price) * item.quantity).toFixed(2)}
                </div>

                <button 
                  className="cart-item-remove"
                  onClick={() => removeFromCart(item.cart_item_id || item.product_id)}
                  title="Remove item"
                >
                  ×
                </button>
              </div>
            ))}

            <div className="cart-items-footer">
              <button className="btn-clear-cart" onClick={clearCart}>
                Clear Cart
              </button>
              <Link to="/products" className="btn-continue">
                ← Continue Shopping
              </Link>
            </div>
          </div>

          {/* Cart Summary */}
          <div className="cart-summary">
            <h3>Order Summary</h3>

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
                <span>Tax (8%)</span>
                <span>${tax.toFixed(2)}</span>
              </div>
              {couponApplied && (
                <div className="summary-row discount">
                  <span>Discount (10%)</span>
                  <span>-${discount.toFixed(2)}</span>
                </div>
              )}
            </div>

            <div className="coupon-section">
              <input
                type="text"
                placeholder="Enter coupon code"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                disabled={couponApplied}
              />
              <button 
                onClick={handleApplyCoupon}
                disabled={couponApplied || !couponCode}
                className="btn btn-outline"
              >
                {couponApplied ? 'Applied' : 'Apply'}
              </button>
            </div>
            {!couponApplied && (
              <p className="coupon-hint">Try "SAVE10" for 10% off</p>
            )}

            <div className="summary-total">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>

            {cartTotal < 100 && (
              <p className="free-shipping-note">
                Add ${(100 - cartTotal).toFixed(2)} more for FREE shipping!
              </p>
            )}

            <button className="btn btn-primary btn-checkout" onClick={handleCheckout}>
              Proceed to Checkout
            </button>

            <div className="secure-checkout">
              <span className="icon">🔒</span>
              <span>Secure Checkout</span>
            </div>

            <div className="payment-methods">
              <span>We Accept:</span>
              <div className="payment-icons">
                <span>💳</span>
                <span>🏦</span>
                <span>📱</span>
              </div>
            </div>
          </div>
        </div>

        {/* Suggested Products */}
        <div className="suggested-products">
          <h3>You May Also Like</h3>
          <div className="suggested-grid">
            <div className="suggested-item">
              <img src="https://via.placeholder.com/200x200?text=Suggested" alt="Suggested" />
              <h4>High Performance GPU</h4>
              <span className="price">$499.99</span>
            </div>
            <div className="suggested-item">
              <img src="https://via.placeholder.com/200x200?text=Suggested" alt="Suggested" />
              <h4>Gaming Keyboard</h4>
              <span className="price">$129.99</span>
            </div>
            <div className="suggested-item">
              <img src="https://via.placeholder.com/200x200?text=Suggested" alt="Suggested" />
              <h4>SSD 1TB NVMe</h4>
              <span className="price">$89.99</span>
            </div>
            <div className="suggested-item">
              <img src="https://via.placeholder.com/200x200?text=Suggested" alt="Suggested" />
              <h4>DDR5 RAM 32GB</h4>
              <span className="price">$149.99</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Cart
