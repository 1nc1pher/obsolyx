import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Footer.css'

function Footer() {
  const { user, isAuthenticated } = useAuth()
  const isBuyer = isAuthenticated && !user?.is_admin && !user?.is_delivery_man

  return (
    <footer className="footer">
      <div className="footer-main">
        <div className="footer-container">
          {/* Company Info */}
          <div className="footer-section company-info">
            <div className="footer-logo">
              <span className="logo-icon">⚡</span>
              <span className="logo-text">Obsolyx</span>
            </div>
            <p className="company-desc">
              Your premier destination for high-quality PC parts and components. 
              Building dreams, one component at a time.
            </p>
            <div className="social-links">
              <a href="#" className="social-link" aria-label="Facebook">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
                </svg>
              </a>
              <a href="#" className="social-link" aria-label="Twitter">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"/>
                </svg>
              </a>
              <a href="#" className="social-link" aria-label="Instagram">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
                </svg>
              </a>
              <a href="#" className="social-link" aria-label="YouTube">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="footer-section">
            <h4>Quick Links</h4>
            <ul>
              <li><Link to="/products">All Products</Link></li>
              <li><Link to="/products?category=1">Processors</Link></li>
              <li><Link to="/products?category=2">Graphics Cards</Link></li>
              <li><Link to="/products?category=3">Motherboards</Link></li>
              <li><Link to="/products?category=4">Memory</Link></li>
            </ul>
          </div>

          {/* Customer Service */}
          {isBuyer && (
            <div className="footer-section">
              <h4>Customer Service</h4>
              <ul>
                <li><Link to="/contact">Help Center</Link></li>
                <li><Link to="/orders">Track Order</Link></li>
                <li><Link to="/contact">Returns & Refunds</Link></li>
                <li><Link to="/contact">Shipping Info</Link></li>
                <li><Link to="/contact">FAQs</Link></li>
              </ul>
            </div>
          )}

          {/* Company */}
          <div className="footer-section">
            <h4>Company</h4>
            <ul>
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/contact">Contact Us</Link></li>
              <li><Link to="/about">Careers</Link></li>
              <li><Link to="/about">Press</Link></li>
              <li><Link to="/about">Blog</Link></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="footer-section newsletter">
            <h4>Stay Updated</h4>
            <p>Subscribe for exclusive deals and new product alerts.</p>
            <form className="newsletter-form">
              <input type="email" placeholder="Enter your email" />
              <button type="submit">Subscribe</button>
            </form>
          </div>
        </div>
      </div>

      {/* Payment Methods */}
      <div className="footer-payments">
        <div className="footer-container">
          <span>We Accept:</span>
          <div className="payment-icons">
            <span className="payment-icon">💳 Visa</span>
            <span className="payment-icon">💳 Mastercard</span>
            <span className="payment-icon">💳 PayPal</span>
            <span className="payment-icon">💳 Apple Pay</span>
            <span className="payment-icon">💳 Google Pay</span>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="footer-bottom">
        <div className="footer-container">
          <p>&copy; {new Date().getFullYear()} Obsolyx. All rights reserved.</p>
          <div className="footer-legal">
            <Link to="/about">Privacy Policy</Link>
            <Link to="/about">Terms of Service</Link>
            <Link to="/about">Cookie Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
