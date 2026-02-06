import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import './ProductCard.css'

function ProductCard({ product }) {
  const { addToCart } = useCart()
  const { user } = useAuth()
  
  const handleAddToCart = (e) => {
    e.preventDefault()
    e.stopPropagation()
    addToCart(product, 1)
  }

  const renderStars = (rating) => {
    const stars = []
    const fullStars = Math.floor(rating || 0)
    
    for (let i = 0; i < 5; i++) {
      stars.push(
        <span key={i} className={`star ${i < fullStars ? 'filled' : ''}`}>
          ★
        </span>
      )
    }
    return stars
  }

  // Get category-specific placeholder image
  const getPlaceholderImage = () => {
    const category = (product.category_name || product.name || '').toLowerCase()
    
    // Use Unsplash API for real product images
    if (category.includes('processor') || category.includes('cpu') || product.name?.includes('Ryzen') || product.name?.includes('Intel')) {
      return 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=300&h=300&fit=crop'
    }
    if (category.includes('graphic') || category.includes('gpu') || product.name?.includes('RTX') || product.name?.includes('GeForce')) {
      return 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=300&h=300&fit=crop'
    }
    if (category.includes('memory') || category.includes('ram') || product.name?.includes('DDR') || product.name?.includes('Vengeance')) {
      return 'https://images.unsplash.com/photo-1562976540-1502c2145186?w=300&h=300&fit=crop'
    }
    if (category.includes('storage') || category.includes('ssd') || product.name?.includes('SSD') || product.name?.includes('Samsung')) {
      return 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=300&h=300&fit=crop'
    }
    if (category.includes('motherboard')) {
      return 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=300&h=300&fit=crop'
    }
    if (category.includes('power') || category.includes('psu')) {
      return 'https://images.unsplash.com/photo-1587202372616-b43abea06c2a?w=300&h=300&fit=crop'
    }
    if (category.includes('case') || category.includes('chassis')) {
      return 'https://images.unsplash.com/photo-1587831990711-23ca6441447b?w=300&h=300&fit=crop'
    }
    if (category.includes('cool') || category.includes('fan')) {
      return 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?w=300&h=300&fit=crop'
    }
    // Default PC parts image
    return 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=300&h=300&fit=crop'
  }

  return (
    <Link to={`/products/${product.product_id}`} className="product-card">
      <div className="product-image-container">
        <img 
          src={product.image_url || getPlaceholderImage()} 
          alt={product.name}
          className="product-image"
          loading="lazy"
          onError={(e) => {
            e.target.src = getPlaceholderImage()
          }}
        />
        {product.stock_quantity === 0 && (
          <span className="out-of-stock-badge">Out of Stock</span>
        )}
        {product.stock_quantity > 0 && product.stock_quantity <= 5 && (
          <span className="low-stock-badge">Only {product.stock_quantity} left</span>
        )}
        {(!user || !user.is_admin) && (
          <button 
            className="quick-add-btn"
            onClick={handleAddToCart}
            disabled={product.stock_quantity === 0}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="9" cy="21" r="1"/>
              <circle cx="20" cy="21" r="1"/>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
            </svg>
            Add to Cart
          </button>
        )}
      </div>
      
      <div className="product-info">
        {product.brand && (
          <span className="product-brand">{product.brand}</span>
        )}
        <h3 className="product-name">{product.name}</h3>
        
        <div className="product-rating">
          <div className="stars">
            {renderStars(product.avg_rating)}
          </div>
          {product.review_count > 0 && (
            <span className="review-count">({product.review_count})</span>
          )}
        </div>
        
        <div className="product-price-row">
          <span className="product-price">${parseFloat(product.base_price).toFixed(2)}</span>
          {product.category_name && (
            <span className="product-category">{product.category_name}</span>
          )}
        </div>
        
        {product.stock_quantity > 0 && (
          <span className="in-stock-text">In Stock</span>
        )}
      </div>
    </Link>
  )
}

export default ProductCard
