import { Link } from 'react-router-dom'
import './NotFound.css'

function NotFound() {
  return (
    <div className="not-found-page">
      <div className="container">
        <div className="not-found-content">
          <div className="error-code">404</div>
          <h1>Page Not Found</h1>
          <p>Oops! The page you're looking for doesn't exist or has been moved.</p>
          <div className="not-found-actions">
            <Link to="/" className="btn btn-primary">Go to Home</Link>
            <Link to="/products" className="btn btn-outline">Browse Products</Link>
          </div>
          <div className="helpful-links">
            <h3>Helpful Links</h3>
            <div className="links-grid">
              <Link to="/products">All Products</Link>
              <Link to="/cart">Shopping Cart</Link>
              <Link to="/orders">My Orders</Link>
              <Link to="/profile">My Account</Link>
              <Link to="/about">About Us</Link>
              <Link to="/contact">Contact Us</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default NotFound
