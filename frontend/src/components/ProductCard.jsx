import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { FALLBACK_PRODUCT_IMAGE, getProductImageUrl } from '../utils/image'
import './ProductCard.css'

function ProductCard({ product }) {
  const { addToCart } = useCart()
  const { user, isAuthenticated } = useAuth()
  
  const handleAddToCart = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const sourceRect = e.currentTarget?.getBoundingClientRect?.()
    addToCart(product, 1, { sourceRect })
  }

  const renderStars = (rating) => {
    const stars = []
    const fullStars = Math.ceil(Number(rating || 0))
    
    for (let i = 0; i < 5; i++) {
      stars.push(
        <span key={i} className={`star ${i < fullStars ? 'filled' : ''}`}>
          ★
        </span>
      )
    }
    return stars
  }

  const productImage = getProductImageUrl(product)

  // Get stock status information
  const getStockStatus = () => {
    const stock = product.stock_quantity || 0
    const lowStockThreshold = 20

    if (stock === 0) {
      return {
        status: 'out-of-stock',
        label: 'Out of Stock',
        message: 'Soon Available',
        percentage: 0,
        color: '#6b7280'
      }
    } else if (stock <= 5) {
      return {
        status: 'low-stock',
        label: `Only ${stock} Left`,
        message: 'Low Stock',
        percentage: Math.max(8, (stock / lowStockThreshold) * 100),
        color: '#ef4444'
      }
    } else if (stock <= 20) {
      return {
        status: 'medium-stock',
        label: 'In Stock',
        message: `${stock} Available`,
        percentage: 66,
        color: '#f59e0b'
      }
    } else {
      return {
        status: 'high-stock',
        label: 'In Stock',
        message: 'High Availability',
        percentage: 100,
        color: '#22c55e'
      }
    }
  }

  const stockStatus = getStockStatus()

  return (
    <Link to={`/products/${product.product_id}`} className="product-card">
      <div className="product-image-container">
        <img 
          src={productImage}
          alt={product.name}
          className="product-image"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_PRODUCT_IMAGE
          }}
        />
        {product.stock_quantity === 0 && (
          <span className="out-of-stock-badge">Out of Stock</span>
        )}
        {product.stock_quantity > 0 && product.stock_quantity <= 5 && (
          <span className="low-stock-badge">Only {product.stock_quantity} left</span>
        )}
        {(!user || (!user.is_admin && !user.is_delivery_man)) && (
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
          <div className="product-prices">
            {product.final_price && parseFloat(product.final_price) < parseFloat(product.base_price) ? (
              <>
                <span className="product-price">${parseFloat(product.final_price).toFixed(2)}</span>
                <span className="product-price-original">${parseFloat(product.base_price).toFixed(2)}</span>
              </>
            ) : (
              <span className="product-price">${parseFloat(product.base_price).toFixed(2)}</span>
            )}
          </div>
          <div className="product-badges">
            {product.discount_percentage > 0 && (
              <span className="discount-badge">-{product.discount_percentage}%</span>
            )}
            {product.category_name && (
              <span className="product-category">{product.category_name}</span>
            )}
          </div>
        </div>

        {/* Stock Status Bar */}
        <div className="stock-status-section">
          <div className="stock-status-header">
            <span className={`stock-status-label ${stockStatus.status}`}>
              {stockStatus.label}
            </span>
            <span className="stock-status-message">{stockStatus.message}</span>
          </div>
          <div className="stock-status-bar">
            <div
              className={`stock-status-fill ${stockStatus.status}`}
              style={{
                width: `${stockStatus.percentage}%`,
                backgroundColor: stockStatus.color
              }}
            />
          </div>
        </div>
      </div>
    </Link>
  )
}

export default ProductCard
