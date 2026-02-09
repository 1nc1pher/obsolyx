import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useCart } from '../context/CartContext'
import api from '../services/api'
import './Home.css'

function Home() {
  const [featuredProducts, setFeaturedProducts] = useState([])
  const [bestDeals, setBestDeals] = useState([])
  const [newArrivals, setNewArrivals] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [countdown, setCountdown] = useState({ hours: 23, minutes: 59, seconds: 59 })
  const { addToCart } = useCart()

  useEffect(() => {
    fetchData()
    
    // Countdown timer for flash deals
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 }
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 }
        } else if (prev.hours > 0) {
          return { hours: prev.hours - 1, minutes: 59, seconds: 59 }
        } else {
          return { hours: 23, minutes: 59, seconds: 59 }
        }
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  const fetchData = async () => {
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        api.get('/products'),
        api.get('/categories')
      ])
      
      const products = productsRes.data || []
      
      // Featured products (first 5)
      setFeaturedProducts(products.slice(0, 5))
      
      // Best deals - products with highest discount
      const deals = [...products]
        .filter(p => p.discount_percentage > 0)
        .sort((a, b) => b.discount_percentage - a.discount_percentage)
        .slice(0, 6)
        .map(p => ({
          ...p,
          soldPercentage: Math.floor(Math.random() * 60 + 20) // Stable random value
        }))
      setBestDeals(deals)
      
      // New arrivals - most recent products
      const arrivals = [...products]
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 4)
      setNewArrivals(arrivals)
      
      setCategories(categoriesRes.data || [])
    } catch (error) {
      console.error('Error fetching data:', error)
      setSampleData()
    } finally {
      setLoading(false)
    }
  }

  const setSampleData = () => {
    const sampleProducts = [
      { product_id: 1, name: 'AMD Ryzen 9 7950X', base_price: 549.99, discount_percentage: 10, brand: 'AMD' },
      { product_id: 2, name: 'Intel Core i9-14900K', base_price: 589.99, discount_percentage: 5, brand: 'Intel' },
      { product_id: 3, name: 'NVIDIA GeForce RTX 4090', base_price: 1599.99, discount_percentage: 0, brand: 'NVIDIA' },
      { product_id: 4, name: 'Corsair Vengeance DDR5 32GB', base_price: 139.99, discount_percentage: 15, brand: 'Corsair' },
      { product_id: 5, name: 'Samsung 990 Pro 2TB', base_price: 179.99, discount_percentage: 12, brand: 'Samsung' }
    ]
    setFeaturedProducts(sampleProducts)
    setBestDeals(sampleProducts.filter(p => p.discount_percentage > 0))
    setNewArrivals(sampleProducts.slice(0, 4))
  }

  const categoryIcons = {
    'Processors': '🔲',
    'Graphics Cards': '🎮',
    'Motherboards': '🔌',
    'Memory': '💾',
    'Storage': '💿',
    'Power Supplies': '⚡',
    'Cases': '🖥️',
    'Cooling': '❄️',
    'Peripherals': '⌨️',
    'Monitors': '🖥️'
  }

  // Get product-specific placeholder image
  const getProductImage = (product) => {
    const name = (product.name || '').toLowerCase()
    
    if (name.includes('ryzen') || name.includes('intel') || name.includes('processor')) {
      return 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=300&h=300&fit=crop'
    }
    if (name.includes('rtx') || name.includes('geforce') || name.includes('radeon') || name.includes('gpu')) {
      return 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=300&h=300&fit=crop'
    }
    if (name.includes('ddr') || name.includes('vengeance') || name.includes('memory') || name.includes('ram')) {
      return 'https://images.unsplash.com/photo-1562976540-1502c2145186?w=300&h=300&fit=crop'
    }
    if (name.includes('ssd') || name.includes('samsung') || name.includes('storage') || name.includes('pro')) {
      return 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=300&h=300&fit=crop'
    }
    return 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=300&h=300&fit=crop'
  }

  const formatNumber = (num) => String(num).padStart(2, '0')

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-container">
          <div className="hero-content">
            <span className="hero-badge">🔥 Premium PC Parts Store</span>
            <h1 className="hero-title">
              Build Your Dream PC with 
              <span className="highlight"> Obsolyx</span>
            </h1>
            <p className="hero-subtitle">
              Discover high-performance components from top brands. 
              From processors to graphics cards, we have everything you need.
            </p>
            <div className="hero-buttons">
              <Link to="/products" className="btn btn-primary btn-lg">
                Shop Now
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="5" y1="12" x2="19" y2="12"/>
                  <polyline points="12 5 19 12 12 19"/>
                </svg>
              </Link>
              <Link to="/about" className="btn btn-outline btn-lg">
                Learn More
              </Link>
            </div>
            <div className="hero-stats">
              <div className="stat">
                <span className="stat-number">10K+</span>
                <span className="stat-label">Products</span>
              </div>
              <div className="stat">
                <span className="stat-number">50+</span>
                <span className="stat-label">Brands</span>
              </div>
              <div className="stat">
                <span className="stat-number">24/7</span>
                <span className="stat-label">Support</span>
              </div>
            </div>
          </div>
          <div className="hero-image">
            <div className="hero-image-wrapper">
              <div className="floating-card card-1">
                <span className="card-icon">🎮</span>
                <span className="card-text">RTX 4090</span>
              </div>
              <div className="floating-card card-2">
                <span className="card-icon">🔲</span>
                <span className="card-text">i9-14900K</span>
              </div>
              <div className="floating-card card-3">
                <span className="card-icon">💾</span>
                <span className="card-text">64GB DDR5</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Flash Deals Section */}
      <section className="flash-deals-section">
        <div className="container">
          <div className="flash-deals-header">
            <div className="flash-title">
              <span className="flash-icon">⚡</span>
              <h2>Flash Deals</h2>
              <span className="flash-badge">Limited Time</span>
            </div>
            <div className="countdown-timer">
              <span className="countdown-label">Ends in:</span>
              <div className="countdown-boxes">
                <div className="countdown-box">
                  <span className="countdown-value">{formatNumber(countdown.hours)}</span>
                  <span className="countdown-unit">Hours</span>
                </div>
                <span className="countdown-separator">:</span>
                <div className="countdown-box">
                  <span className="countdown-value">{formatNumber(countdown.minutes)}</span>
                  <span className="countdown-unit">Mins</span>
                </div>
                <span className="countdown-separator">:</span>
                <div className="countdown-box">
                  <span className="countdown-value">{formatNumber(countdown.seconds)}</span>
                  <span className="countdown-unit">Secs</span>
                </div>
              </div>
            </div>
          </div>
          
          {loading ? (
            <div className="loading"><div className="spinner"></div></div>
          ) : bestDeals.length > 0 ? (
            <div className="flash-deals-grid">
              {bestDeals.map(product => (
                <Link key={product.product_id} to={`/products/${product.product_id}`} className="flash-deal-card">
                  <div className="deal-badge">-{product.discount_percentage}%</div>
                  <div className="deal-image">
                    <img 
                      src={product.image_url || getProductImage(product)} 
                      alt={product.name}
                      onError={(e) => { e.target.src = getProductImage(product) }}
                    />
                  </div>
                  <div className="deal-info">
                    <h4 className="deal-name">{product.name}</h4>
                    <p className="deal-brand">{product.brand}</p>
                    <div className="deal-prices">
                      <span className="deal-original">${parseFloat(product.base_price).toFixed(2)}</span>
                      <span className="deal-current">
                        ${(parseFloat(product.base_price) * (1 - product.discount_percentage / 100)).toFixed(2)}
                      </span>
                    </div>
                    <div className="deal-progress">
                      <div className="deal-progress-bar" style={{ width: `${product.soldPercentage}%` }}></div>
                      <span className="deal-sold">{product.soldPercentage}% Sold</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>Check back soon for amazing deals!</p>
            </div>
          )}
        </div>
      </section>

      {/* Features Bar */}
      <section className="features-bar">
        <div className="container">
          <div className="features-grid">
            <div className="feature-item">
              <span className="feature-icon">🚚</span>
              <div>
                <h4>Free Shipping</h4>
                <p>On orders over $500</p>
              </div>
            </div>
            <div className="feature-item">
              <span className="feature-icon">🔒</span>
              <div>
                <h4>Secure Payments</h4>
                <p>100% Protected</p>
              </div>
            </div>
            <div className="feature-item">
              <span className="feature-icon">↩️</span>
              <div>
                <h4>Easy Returns</h4>
                <p>30-Day Returns</p>
              </div>
            </div>
            <div className="feature-item">
              <span className="feature-icon">💬</span>
              <div>
                <h4>24/7 Support</h4>
                <p>Expert Help</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="categories-section section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Shop by Category</h2>
            <p className="section-subtitle">Find the perfect components for your build</p>
          </div>
          <div className="categories-grid">
            {categories.length > 0 ? categories.map(category => (
              <Link 
                key={category.category_id} 
                to={`/products?category=${category.category_id}`}
                className="category-card"
              >
                <div className="category-icon">
                  {categoryIcons[category.name] || '🔧'}
                </div>
                <h3 className="category-name">{category.name}</h3>
                <span className="category-arrow">→</span>
              </Link>
            )) : (
              ['Processors', 'Graphics Cards', 'Memory', 'Storage', 'Motherboards', 'Power Supplies'].map((cat, idx) => (
                <Link key={idx} to={`/products?category=${idx + 1}`} className="category-card">
                  <div className="category-icon">{categoryIcons[cat] || '🔧'}</div>
                  <h3 className="category-name">{cat}</h3>
                  <span className="category-arrow">→</span>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Best Sellers / Featured Products */}
      <section className="featured-section section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">🏆 Best Sellers</h2>
              <p className="section-subtitle">Top picks loved by our customers</p>
            </div>
            <Link to="/products" className="view-all-link">
              View All Products →
            </Link>
          </div>
          
          {loading ? (
            <div className="loading"><div className="spinner"></div></div>
          ) : featuredProducts.length > 0 ? (
            <div className="best-sellers-horizontal">
              {featuredProducts.map(product => (
                <Link key={product.product_id} to={`/products/${product.product_id}`} className="horizontal-product-card">
                  <div className="horizontal-product-image">
                    <img 
                      src={product.image_url || getProductImage(product)} 
                      alt={product.name}
                      onError={(e) => { e.target.src = getProductImage(product) }}
                    />
                    {product.discount_percentage > 0 && (
                      <span className="discount-tag">-{product.discount_percentage}%</span>
                    )}
                  </div>
                  <div className="horizontal-product-info">
                    <span className="horizontal-brand">{product.brand}</span>
                    <h4 className="horizontal-name">{product.name}</h4>
                    <div className="horizontal-rating">
                      <span className="stars">★★★★★</span>
                      <span className="reviews">(124)</span>
                    </div>
                    <div className="horizontal-price">
                      {product.discount_percentage > 0 ? (
                        <>
                          <span className="current-price">
                            ${(parseFloat(product.base_price) * (1 - product.discount_percentage / 100)).toFixed(2)}
                          </span>
                          <span className="original-price">${parseFloat(product.base_price).toFixed(2)}</span>
                        </>
                      ) : (
                        <span className="current-price">${parseFloat(product.base_price).toFixed(2)}</span>
                      )}
                    </div>
                    <button className="add-to-cart-btn" onClick={(e) => { e.preventDefault(); addToCart(product, 1); }}>
                      Add to Cart
                    </button>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No products available yet. Check back soon!</p>
            </div>
          )}
        </div>
      </section>

      {/* Discount Banner */}
      <section className="discount-banner-section">
        <div className="container">
          <div className="discount-banner">
            <div className="discount-content">
              <span className="discount-tag">🎉 SPECIAL OFFER</span>
              <h2>Up to <span className="discount-amount">30% OFF</span> on Gaming GPUs</h2>
              <p>Limited time offer on RTX 4000 & RX 7000 series graphics cards. Build your ultimate gaming setup today!</p>
              <div className="discount-features">
                <span>✓ Free Shipping</span>
                <span>✓ 2-Year Warranty</span>
                <span>✓ Easy Returns</span>
              </div>
              <Link to="/products?category=2" className="btn btn-light btn-lg">
                Shop GPUs Now
              </Link>
            </div>
            <div className="discount-visual">
              <div className="discount-circle">
                <span className="discount-percent">30%</span>
                <span className="discount-off">OFF</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="new-arrivals-section section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">🆕 New Arrivals</h2>
              <p className="section-subtitle">Fresh products just landed</p>
            </div>
            <Link to="/products?sort=newest" className="view-all-link">
              See All New Products →
            </Link>
          </div>
          
          <div className="new-arrivals-grid">
            {(newArrivals.length > 0 ? newArrivals : featuredProducts.slice(0, 4)).map(product => (
              <Link key={product.product_id} to={`/products/${product.product_id}`} className="arrival-card">
                <div className="arrival-new-badge">NEW</div>
                <div className="arrival-image">
                  <span className="arrival-emoji">🖥️</span>
                </div>
                <div className="arrival-info">
                  <span className="arrival-brand">{product.brand}</span>
                  <h4 className="arrival-name">{product.name}</h4>
                  <div className="arrival-price">
                    ${parseFloat(product.base_price || 0).toFixed(2)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="why-us-section section">
        <div className="container">
          <div className="section-header text-center">
            <h2 className="section-title">Why Choose Obsolyx?</h2>
            <p className="section-subtitle">We're committed to providing the best PC building experience</p>
          </div>
          <div className="why-us-grid">
            <div className="why-us-card">
              <div className="why-us-icon">🚀</div>
              <h3>Fast Delivery</h3>
              <p>Same-day dispatch on orders placed before 2 PM. Track your order in real-time.</p>
            </div>
            <div className="why-us-card">
              <div className="why-us-icon">✅</div>
              <h3>Quality Guaranteed</h3>
              <p>All products are 100% genuine with manufacturer warranty and our quality assurance.</p>
            </div>
            <div className="why-us-card">
              <div className="why-us-icon">👥</div>
              <h3>Expert Support</h3>
              <p>Our tech experts are available 24/7 to help you choose the right components.</p>
            </div>
            <div className="why-us-card">
              <div className="why-us-icon">💰</div>
              <h3>Best Prices</h3>
              <p>Competitive pricing with price match guarantee. Get the best value for your money.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Newsletter Section */}
      <section className="newsletter-section">
        <div className="container">
          <div className="newsletter-content">
            <h2>🎁 Subscribe for Exclusive Deals</h2>
            <p>Join our newsletter and get 10% off your first order plus exclusive access to new products and promotions.</p>
            <form className="newsletter-form-home" onSubmit={(e) => e.preventDefault()}>
              <input type="email" placeholder="Enter your email address" />
              <button type="submit" className="btn btn-primary">
                Subscribe
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home
