import { useState, useContext, useEffect } from 'react'
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import api from '../services/api'
import './Admin.css'

function Admin() {
  const { user, logout, isAuthenticated } = useContext(AuthContext)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const editProductId = searchParams.get('edit')
  
  const [activeTab, setActiveTab] = useState('dashboard')
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [users, setUsers] = useState([])
  const [coupons, setCoupons] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddProduct, setShowAddProduct] = useState(false)
  const [showAddCategory, setShowAddCategory] = useState(false)
  const [showAddCoupon, setShowAddCoupon] = useState(false)
  const [productImageFile, setProductImageFile] = useState(null)
  const [productImagePreview, setProductImagePreview] = useState('')
  const [categoryImageFile, setCategoryImageFile] = useState(null)
  const [categoryImagePreview, setCategoryImagePreview] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)
  
  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    base_price: '',
    discount_percentage: 0,
    stock_quantity: 0,
    category_id: '',
    brand: '',
    model: '',
    image_url: ''
  })
  
  const [newCategory, setNewCategory] = useState({
    name: '',
    description: '',
    image_url: ''
  })
  
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    description: '',
    discount_type: 'percentage',
    discount_value: '',
    minimum_order_amount: '',
    max_uses: '',
    start_date: '',
    end_date: '',
    is_active: true
  })
  
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalUsers: 0,
    totalRevenue: 0
  })

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    if (!user?.is_admin) {
      navigate('/dashboard')
      return
    }
    fetchAdminData()
    
    // If edit parameter is present, switch to products tab and load product
    if (editProductId) {
      setActiveTab('products')
      loadProductForEdit(editProductId)
    }
  }, [isAuthenticated, user, navigate, editProductId])

  const fetchAdminData = async () => {
    setLoading(true)
    try {
      const [productsRes, categoriesRes, ordersRes, couponsRes] = await Promise.all([
        api.get('/products').catch(() => ({ data: [] })),
        api.get('/categories').catch(() => ({ data: [] })),
        api.get('/orders').catch(() => ({ data: [] })),
        api.get('/coupons').catch(() => ({ data: [] }))
      ])
      
      setProducts(productsRes.data || [])
      setCategories(categoriesRes.data || [])
      setOrders(ordersRes.data || [])
      setCoupons(couponsRes.data || [])
      
      const totalRevenue = (ordersRes.data || []).reduce(
        (sum, order) => sum + parseFloat(order.total_amount || 0), 0
      )
      
      const totalProductsInStock = (productsRes.data || []).reduce(
        (sum, product) => sum + parseInt(product.stock_quantity || 0), 0
      )
      
      setStats({
        totalProducts: totalProductsInStock,
        totalOrders: (ordersRes.data || []).length,
        totalUsers: 0,
        totalRevenue
      })
    } catch (error) {
      console.error('Error fetching admin data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/')
  }
  
  const loadProductForEdit = async (productId) => {
    try {
      const response = await api.get(`/products/${productId}`)
      const product = response.data
      setNewProduct({
        product_id: product.product_id,
        name: product.name,
        description: product.description,
        base_price: product.base_price,
        discount_percentage: product.discount_percentage || 0,
        stock_quantity: product.stock_quantity,
        category_id: product.category_id,
        brand: product.brand,
        model: product.model,
        image_url: product.image_url
      })
      setShowAddProduct(true)
    } catch (error) {
      console.error('Error loading product:', error)
      alert('Failed to load product for editing')
    }
  }

  const handleProductChange = (e) => {
    const { name, value } = e.target
    setNewProduct(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleProductImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB')
        return
      }
      setProductImageFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setProductImagePreview(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleCategoryImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB')
        return
      }
      setCategoryImageFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setCategoryImagePreview(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }

  const uploadImage = async (file, type = 'product') => {
    const formData = new FormData()
    formData.append('image', file)
    
    try {
      const response = await api.post(`/upload/${type}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      return response.data.imageUrl
    } catch (error) {
      console.error('Error uploading image:', error)
      throw error
    }
  }

  const handleCategoryChange = (e) => {
    const { name, value } = e.target
    setNewCategory(prev => ({
      ...prev,
      [name]: value
    }))
  }
  
  const handleCouponChange = (e) => {
    const { name, value, type, checked } = e.target
    setNewCoupon(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const handleAddProduct = async (e) => {
    e.preventDefault()
    setUploadingImage(true)
    try {
      let imageUrl = newProduct.image_url
      
      // Upload image if file is selected
      if (productImageFile) {
        imageUrl = await uploadImage(productImageFile, 'product')
      }
      
      const productData = {
        name: newProduct.name,
        description: newProduct.description,
        base_price: parseFloat(newProduct.base_price),
        discount_percentage: parseFloat(newProduct.discount_percentage) || 0,
        stock_quantity: parseInt(newProduct.stock_quantity) || 0,
        category_id: parseInt(newProduct.category_id) || null,
        brand: newProduct.brand,
        model: newProduct.model,
        image_url: imageUrl
      }
      
      // Check if editing or adding new product
      if (newProduct.product_id) {
        await api.put(`/products/${newProduct.product_id}`, productData)
        alert('Product updated successfully!')
      } else {
        await api.post('/products', productData)
        alert('Product added successfully!')
      }
      
      setShowAddProduct(false)
      setNewProduct({
        name: '',
        description: '',
        base_price: '',
        discount_percentage: 0,
        stock_quantity: 0,
        category_id: '',
        brand: '',
        model: '',
        image_url: ''
      })
      setProductImageFile(null)
      setProductImagePreview('')
      fetchAdminData()
      
      // Remove edit parameter if present
      if (searchParams.get('edit')) {
        navigate('/admin')
      }
    } catch (error) {
      console.error('Error saving product:', error)
      alert('Failed to save product. Please try again.')
    } finally {
      setUploadingImage(false)
    }
  }

  const handleAddCategory = async (e) => {
    e.preventDefault()
    setUploadingImage(true)
    try {
      let imageUrl = newCategory.image_url
      
      // Upload image if file is selected
      if (categoryImageFile) {
        imageUrl = await uploadImage(categoryImageFile, 'category')
      }
      
      await api.post('/categories', { ...newCategory, image_url: imageUrl })
      setShowAddCategory(false)
      setNewCategory({ name: '', description: '', image_url: '' })
      setCategoryImageFile(null)
      setCategoryImagePreview('')
      fetchAdminData()
  
  const handleAddCoupon = async (e) => {
    e.preventDefault()
    try {
      const couponData = {
        ...newCoupon,
        discount_value: parseFloat(newCoupon.discount_value),
        minimum_order_amount: parseFloat(newCoupon.minimum_order_amount) || 0,
        max_uses: newCoupon.max_uses ? parseInt(newCoupon.max_uses) : null,
        start_date: newCoupon.start_date || null,
        end_date: newCoupon.end_date || null
      }
      
      await api.post('/coupons', couponData)
      setShowAddCoupon(false)
      setNewCoupon({
        code: '',
        description: '',
        discount_type: 'percentage',
        discount_value: '',
        minimum_order_amount: '',
        max_uses: '',
        start_date: '',
        end_date: '',
        is_active: true
      })
      fetchAdminData()
      alert('Coupon created successfully!')
    } catch (error) {
      console.error('Error creating coupon:', error)
      alert(error.response?.data?.message || 'Failed to create coupon. Please try again.')
    }
  }
      alert('Category added successfully!')
    } catch (error) {
      console.error('Error adding category:', error)
      alert('Failed to add category. Please try again.')
    } finally {
      setUploadingImage(false)
    }
  }

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return
    try {
      await api.delete(`/products/${productId}`)
      fetchAdminData()
      alert('Product deleted successfully!')
    } catch (error) {
      console.error('Error deleting product:', error)
      alert('Failed to delete product.')
    }
  }

  const handleDeleteCategory = async (categoryId) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return
    try {
      await api.delete(`/categories/${categoryId}`)
      fetchAdminData()
      alert('Category deleted successfully!')
    } catch (error) {
      console.error('Error deleting category:', error)
      alert('Failed to delete category.')
    }
  }  
  const handleDeleteCoupon = async (couponId) => {
    if (!window.confirm('Are you sure you want to delete this coupon?')) return
    try {
      await api.delete(`/coupons/${couponId}`)
      fetchAdminData()
      alert('Coupon deleted successfully!')
    } catch (error) {
      console.error('Error deleting coupon:', error)
      alert('Failed to delete coupon')
    }
  }
  
  const handleToggleCoupon = async (couponId, currentStatus) => {
    try {
      const coupon = coupons.find(c => c.coupon_id === couponId)
      await api.put(`/coupons/${couponId}`, {
        ...coupon,
        is_active: !currentStatus
      })
      fetchAdminData()
    } catch (error) {
      console.error('Error toggling coupon:', error)
      alert('Failed to update coupon status')
    }
  }
  if (loading) {
    return (
      <div className="admin-page">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading admin dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-page">
      <div className="admin-container">
        {/* Sidebar */}
        <aside className="admin-sidebar">
          <div className="admin-profile">
            <div className="admin-avatar">
              <span>👨‍💼</span>
            </div>
            <h3>{user?.name || `${user?.first_name} ${user?.last_name}`}</h3>
            <span className="admin-badge">Administrator</span>
          </div>
          
          <nav className="admin-nav">
            <button 
              className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              <span className="icon">📊</span>
              Dashboard
            </button>
            <button 
              className={`nav-item ${activeTab === 'products' ? 'active' : ''}`}
              onClick={() => setActiveTab('products')}
            >
              <span className="icon">📦</span>
              Products
            </button>
            <button 
              className={`nav-item ${activeTab === 'categories' ? 'active' : ''}`}
              onClick={() => setActiveTab('categories')}
            >
              <span className="icon">🏷️</span>
              Categories
            </button>
            <button 
              className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              <span className="icon">🛒</span>
              Orders
            </button>
            <button 
              className={`nav-item ${activeTab === 'coupons' ? 'active' : ''}`}
              onClick={() => setActiveTab('coupons')}
            >
              <span className="icon">🎟️</span>
              Coupons
            </button>
            <button 
              className={`nav-item ${activeTab === 'users' ? 'active' : ''}`}
              onClick={() => setActiveTab('users')}
            >
              <span className="icon">👥</span>
              Users
            </button>
            <button className="nav-item logout" onClick={handleLogout}>
              <span className="icon">🚪</span>
              Logout
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="admin-main">
          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <div className="admin-dashboard">
              <h1>Admin Dashboard</h1>
              <p className="welcome-text">Welcome back, {user?.first_name}! Here's what's happening with your store.</p>
              
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon products">📦</div>
                  <div className="stat-info">
                    <h3>{stats.totalProducts}</h3>
                    <p>Total Products</p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon orders">🛒</div>
                  <div className="stat-info">
                    <h3>{stats.totalOrders}</h3>
                    <p>Total Orders</p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon categories">🏷️</div>
                  <div className="stat-info">
                    <h3>{categories.length}</h3>
                    <p>Categories</p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon revenue">💰</div>
                  <div className="stat-info">
                    <h3>${stats.totalRevenue.toFixed(2)}</h3>
                    <p>Total Revenue</p>
                  </div>
                </div>
              </div>

              <div className="quick-actions">
                <h2>Quick Actions</h2>
                <div className="actions-grid">
                  <button className="action-btn" onClick={() => { setActiveTab('products'); setShowAddProduct(true); }}>
                    <span className="action-icon">➕</span>
                    Add New Product
                  </button>
                  <button className="action-btn" onClick={() => { setActiveTab('categories'); setShowAddCategory(true); }}>
                    <span className="action-icon">🏷️</span>
                    Add Category
                  </button>
                  <button className="action-btn" onClick={() => setActiveTab('orders')}>
                    <span className="action-icon">📋</span>
                    View Orders
                  </button>
                </div>
              </div>

              <div className="recent-section">
                <h2>Recent Orders</h2>
                {orders.length > 0 ? (
                  <div className="recent-orders-table">
                    <table>
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Date</th>
                          <th>Status</th>
                          <th>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.slice(0, 5).map(order => (
                          <tr key={order.order_id}>
                            <td>#{order.order_id}</td>
                            <td>{new Date(order.created_at).toLocaleDateString()}</td>
                            <td>
                              <span className={`status-badge ${order.order_status}`}>
                                {order.order_status}
                              </span>
                            </td>
                            <td>${parseFloat(order.total_amount).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="no-data">No orders yet.</p>
                )}
              </div>
            </div>
          )}

          {/* Products Tab */}
          {activeTab === 'products' && (
            <div className="admin-products">
              <div className="section-header">
                <h1>Products Management</h1>
                <button className="btn btn-primary" onClick={() => setShowAddProduct(true)}>
                  ➕ Add Product
                </button>
              </div>

              {/* Add Product Modal */}
              {showAddProduct && (
                <div className="modal-overlay">
                  <div className="modal">
                    <div className="modal-header">
                      <h2>{newProduct.product_id ? 'Edit Product' : 'Add New Product'}</h2>
                      <button className="close-btn" onClick={() => {
                        setShowAddProduct(false)
                        setNewProduct({ name: '', description: '', base_price: '', discount_percentage: 0, stock_quantity: 0, category_id: '', brand: '', model: '', image_url: '' })
                        setProductImageFile(null)
                        setProductImagePreview('')
                        if (searchParams.get('edit')) navigate('/admin')
                      }}>✕</button>
                    </div>
                    <form className="add-form" onSubmit={handleAddProduct}>
                      <div className="form-row">
                        <div className="form-group">
                          <label>Product Name *</label>
                          <input
                            type="text"
                            name="name"
                            value={newProduct.name}
                            onChange={handleProductChange}
                            placeholder="Enter product name"
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label>Category *</label>
                          <select
                            name="category_id"
                            value={newProduct.category_id}
                            onChange={handleProductChange}
                            required
                          >
                            <option value="">Select Category</option>
                            {categories.map(cat => (
                              <option key={cat.category_id} value={cat.category_id}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      
                      <div className="form-group">
                        <label>Description</label>
                        <textarea
                          name="description"
                          value={newProduct.description}
                          onChange={handleProductChange}
                          placeholder="Enter product description"
                          rows="3"
                        />
                      </div>
                      
                      <div className="form-row">
                        <div className="form-group">
                          <label>Brand</label>
                          <input
                            type="text"
                            name="brand"
                            value={newProduct.brand}
                            onChange={handleProductChange}
                            placeholder="e.g., AMD, Intel, NVIDIA"
                          />
                        </div>
                        <div className="form-group">
                          <label>Model</label>
                          <input
                            type="text"
                            name="model"
                            value={newProduct.model}
                            onChange={handleProductChange}
                            placeholder="e.g., RTX 4090"
                          />
                        </div>
                      </div>
                      
                      <div className="form-row">
                        <div className="form-group">
                          <label>Base Price ($) *</label>
                          <input
                            type="number"
                            name="base_price"
                            value={newProduct.base_price}
                            onChange={handleProductChange}
                            placeholder="0.00"
                            step="0.01"
                            min="0"
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label>Discount (%)</label>
                          <input
                            type="number"
                            name="discount_percentage"
                            value={newProduct.discount_percentage}
                            onChange={handleProductChange}
                            placeholder="0"
                            min="0"
                            max="100"
                          />
                        </div>
                        <div className="form-group">
                          <label>Stock Quantity</label>
                          <input
                            type="number"
                            name="stock_quantity"
                            value={newProduct.stock_quantity}
                            onChange={handleProductChange}
                            placeholder="0"
                            min="0"
                          />
                        </div>
                      </div>
                      
                      <div className="form-group">
                        <label>Product Image</label>
                        <div className="image-upload-container">
                          <input
                            type="file"
                            id="product-image-input"
                            accept="image/*"
                            onChange={handleProductImageChange}
                            style={{ display: 'none' }}
                          />
                          <label htmlFor="product-image-input" className="image-upload-button">
                            📷 Choose Image
                          </label>
                          {productImagePreview && (
                            <div className="image-preview">
                              <img src={productImagePreview} alt="Preview" />
                              <button 
                                type="button" 
                                className="remove-image"
                                onClick={() => {
                                  setProductImageFile(null)
                                  setProductImagePreview('')
                                }}
                              >
                                ✕
                              </button>
                            </div>
                          )}
                          <small>Max size: 5MB. Supported formats: JPG, PNG, GIF, WEBP</small>
                        </div>
                      </div>
                      
                      <div className="modal-actions">
                        <button type="button" className="btn btn-secondary" onClick={() => {
                          setShowAddProduct(false)
                          setNewProduct({ name: '', description: '', base_price: '', discount_percentage: 0, stock_quantity: 0, category_id: '', brand: '', model: '', image_url: '' })
                          setProductImageFile(null)
                          setProductImagePreview('')
                          if (searchParams.get('edit')) navigate('/admin')
                        }}>
                          Cancel
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={uploadingImage}>
                          {uploadingImage ? 'Uploading...' : (newProduct.product_id ? 'Update Product' : 'Add Product')}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Products List */}
              <div className="products-table">
                {products.length > 0 ? (
                  <table>
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Brand</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map(product => (
                        <tr key={product.product_id}>
                          <td>#{product.product_id}</td>
                          <td>{product.name}</td>
                          <td>{product.brand || '-'}</td>
                          <td>{product.category_name || '-'}</td>
                          <td>${parseFloat(product.base_price).toFixed(2)}</td>
                          <td>
                            <span className={`stock-badge ${product.stock_quantity > 0 ? 'in-stock' : 'out-of-stock'}`}>
                              {product.stock_quantity}
                            </span>
                          </td>
                          <td>
                            <button 
                              className="action-btn-sm edit" 
                              title="Edit"
                              onClick={() => loadProductForEdit(product.product_id)}
                            >
                              ✏️
                            </button>
                            <button 
                              className="action-btn-sm delete" 
                              title="Delete"
                              onClick={() => handleDeleteProduct(product.product_id)}
                            >
                              🗑️
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="empty-state">
                    <span className="empty-icon">📦</span>
                    <h3>No Products Yet</h3>
                    <p>Start by adding your first product.</p>
                    <button className="btn btn-primary" onClick={() => setShowAddProduct(true)}>
                      Add Product
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Categories Tab */}
          {activeTab === 'categories' && (
            <div className="admin-categories">
              <div className="section-header">
                <h1>Categories Management</h1>
                <button className="btn btn-primary" onClick={() => setShowAddCategory(true)}>
                  ➕ Add Category
                </button>
              </div>

              {/* Add Category Modal */}
              {showAddCategory && (
                <div className="modal-overlay">
                  <div className="modal">
                    <div className="modal-header">
                      <h2>Add New Category</h2>
                      <button className="close-btn" onClick={() => setShowAddCategory(false)}>✕</button>
                    </div>
                    <form className="add-form" onSubmit={handleAddCategory}>
                      <div className="form-group">
                        <label>Category Name *</label>
                        <input
                          type="text"
                          name="name"
                          value={newCategory.name}
                          onChange={handleCategoryChange}
                          placeholder="e.g., Graphics Cards, Processors"
                          required
                        />
                      </div>
                      
                      <div className="form-group">
                        <label>Description</label>
                        <textarea
                          name="description"
                          value={newCategory.description}
                          onChange={handleCategoryChange}
                          placeholder="Enter category description"
                          rows="3"
                        />
                      </div>
                      
                      <div className="form-group">
                        <label>Category Image</label>
                        <div className="image-upload-container">
                          <input
                            type="file"
                            id="category-image-input"
                            accept="image/*"
                            onChange={handleCategoryImageChange}
                            style={{ display: 'none' }}
                          />
                          <label htmlFor="category-image-input" className="image-upload-button">
                            📷 Choose Image
                          </label>
                          {categoryImagePreview && (
                            <div className="image-preview">
                              <img src={categoryImagePreview} alt="Preview" />
                              <button 
                                type="button" 
                                className="remove-image"
                                onClick={() => {
                                  setCategoryImageFile(null)
                                  setCategoryImagePreview('')
                                }}
                              >
                                ✕
                              </button>
                            </div>
                          )}
                          <small>Max size: 5MB. Supported formats: JPG, PNG, GIF, WEBP</small>
                        </div>
                      </div>
                      
                      <div className="modal-actions">
                        <button type="button" className="btn btn-secondary" onClick={() => setShowAddCategory(false)}>
                          Cancel
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={uploadingImage}>
                          {uploadingImage ? 'Uploading...' : 'Add Category'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Categories List */}
              <div className="categories-grid-admin">
                {categories.length > 0 ? (
                  categories.map(category => (
                    <div key={category.category_id} className="category-card-admin">
                      <div className="category-icon-admin">🏷️</div>
                      <h3>{category.name}</h3>
                      <p>{category.description || 'No description'}</p>
                      <div className="category-actions">
                        <button className="action-btn-sm edit" title="Edit">✏️</button>
                        <button 
                          className="action-btn-sm delete" 
                          title="Delete"
                          onClick={() => handleDeleteCategory(category.category_id)}
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty-state">
                    <span className="empty-icon">🏷️</span>
                    <h3>No Categories Yet</h3>
                    <p>Start by adding your first category.</p>
                    <button className="btn btn-primary" onClick={() => setShowAddCategory(true)}>
                      Add Category
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Orders Tab */}
          {activeTab === 'orders' && (
            <div className="admin-orders">
              <div className="section-header">
                <h1>Orders Management</h1>
              </div>

              <div className="orders-table">
                {orders.length > 0 ? (
                  <table>
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Customer</th>
                        <th>Status</th>
                        <th>Total</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map(order => (
                        <tr key={order.order_id}>
                          <td>#{order.order_id}</td>
                          <td>{new Date(order.created_at).toLocaleDateString()}</td>
                          <td>{order.first_name} {order.last_name} ({order.email})</td>
                          <td>
                            <span className={`status-badge ${order.order_status}`}>
                              {order.order_status}
                            </span>
                          </td>
                          <td>${parseFloat(order.total_amount || 0).toFixed(2)}</td>
                          <td>
                            <button className="action-btn-sm view" title="View">👁️</button>
                            <button className="action-btn-sm edit" title="Update Status">✏️</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="empty-state">
                    <span className="empty-icon">🛒</span>
                    <h3>No Orders Yet</h3>
                    <p>Orders will appear here once customers start purchasing.</p>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* Coupons Tab */}
          {activeTab === 'coupons' && (
            <div className="tab-content">
              <div className="content-header">
                <div>
                  <h2>Coupons</h2>
                  <p>{coupons.length} total coupons</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowAddCoupon(true)}>
                  + Create Coupon
                </button>
              </div>

              {/* Add Coupon Modal */}
              {showAddCoupon && (
                <div className="modal-overlay" onClick={() => setShowAddCoupon(false)}>
                  <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                    <div className="modal-header">
                      <h3>Create New Coupon</h3>
                      <button className="close-btn" onClick={() => setShowAddCoupon(false)}>✕</button>
                    </div>
                    
                    <form className="add-form" onSubmit={handleAddCoupon}>
                      <div className="form-row">
                        <div className="form-group">
                          <label>Coupon Code *</label>
                          <input
                            type="text"
                            name="code"
                            value={newCoupon.code}
                            onChange={handleCouponChange}
                            placeholder="e.g., SAVE20"
                            required
                            style={{ textTransform: 'uppercase' }}
                          />
                        </div>
                        <div className="form-group">
                          <label>Discount Type *</label>
                          <select
                            name="discount_type"
                            value={newCoupon.discount_type}
                            onChange={handleCouponChange}
                            required
                          >
                            <option value="percentage">Percentage (%)</option>
                            <option value="fixed">Fixed Amount ($)</option>
                          </select>
                        </div>
                      </div>
                      
                      <div className="form-row">
                        <div className="form-group">
                          <label>Discount Value *</label>
                          <input
                            type="number"
                            name="discount_value"
                            value={newCoupon.discount_value}
                            onChange={handleCouponChange}
                            placeholder={newCoupon.discount_type === 'percentage' ? '10' : '20'}
                            min="0"
                            step="0.01"
                            required
                          />
                          <small>{newCoupon.discount_type === 'percentage' ? '(e.g., 10 for 10% off)' : '(e.g., 20 for $20 off)'}</small>
                        </div>
                        <div className="form-group">
                          <label>Minimum Order Amount</label>
                          <input
                            type="number"
                            name="minimum_order_amount"
                            value={newCoupon.minimum_order_amount}
                            onChange={handleCouponChange}
                            placeholder="0"
                            min="0"
                            step="0.01"
                          />
                        </div>
                      </div>
                      
                      <div className="form-group">
                        <label>Description</label>
                        <textarea
                          name="description"
                          value={newCoupon.description}
                          onChange={handleCouponChange}
                          placeholder="Enter coupon description"
                          rows="2"
                        />
                      </div>
                      
                      <div className="form-row">
                        <div className="form-group">
                          <label>Start Date</label>
                          <input
                            type="datetime-local"
                            name="start_date"
                            value={newCoupon.start_date}
                            onChange={handleCouponChange}
                          />
                        </div>
                        <div className="form-group">
                          <label>End Date</label>
                          <input
                            type="datetime-local"
                            name="end_date"
                            value={newCoupon.end_date}
                            onChange={handleCouponChange}
                          />
                        </div>
                      </div>
                      
                      <div className="form-row">
                        <div className="form-group">
                          <label>Max Uses (leave empty for unlimited)</label>
                          <input
                            type="number"
                            name="max_uses"
                            value={newCoupon.max_uses}
                            onChange={handleCouponChange}
                            placeholder="Unlimited"
                            min="1"
                          />
                        </div>
                        <div className="form-group">
                          <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <input
                              type="checkbox"
                              name="is_active"
                              checked={newCoupon.is_active}
                              onChange={handleCouponChange}
                              style={{ width: 'auto', margin: 0 }}
                            />
                            Active
                          </label>
                        </div>
                      </div>
                      
                      <div className="modal-actions">
                        <button type="button" className="btn btn-secondary" onClick={() => setShowAddCoupon(false)}>
                          Cancel
                        </button>
                        <button type="submit" className="btn btn-primary">
                          Create Coupon
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Coupons Table */}
              <div className="coupons-table">
                {coupons.length > 0 ? (
                  <table>
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Type</th>
                        <th>Discount</th>
                        <th>Min. Order</th>
                        <th>Usage</th>
                        <th>Valid Until</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {coupons.map(coupon => (
                        <tr key={coupon.coupon_id}>
                          <td><strong>{coupon.code}</strong></td>
                          <td>{coupon.discount_type === 'percentage' ? 'Percentage' : 'Fixed'}</td>
                          <td>
                            {coupon.discount_type === 'percentage' 
                              ? `${coupon.discount_value}%` 
                              : `$${parseFloat(coupon.discount_value).toFixed(2)}`}
                          </td>
                          <td>${parseFloat(coupon.minimum_order_amount).toFixed(2)}</td>
                          <td>{coupon.used_count || 0}{coupon.max_uses ? ` / ${coupon.max_uses}` : ' / ∞'}</td>
                          <td>{coupon.end_date ? new Date(coupon.end_date).toLocaleDateString() : 'No expiry'}</td>
                          <td>
                            <span className={`status-badge ${coupon.is_active ? 'active' : 'inactive'}`}>
                              {coupon.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td>
                            <div className="action-buttons">
                              <button 
                                className="btn-icon" 
                                onClick={() => handleToggleCoupon(coupon.coupon_id, coupon.is_active)}
                                title={coupon.is_active ? 'Deactivate' : 'Activate'}
                              >
                                {coupon.is_active ? '🔴' : '🟢'}
                              </button>
                              <button 
                                className="btn-icon btn-delete" 
                                onClick={() => handleDeleteCoupon(coupon.coupon_id)}
                                title="Delete"
                              >
                                🗑️
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="empty-state">
                    <p>No coupons created yet</p>
                    <button className="btn btn-primary" onClick={() => setShowAddCoupon(true)}>
                      Create Your First Coupon
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div className="admin-users">
              <div className="section-header">
                <h1>Users Management</h1>
              </div>
              
              <div className="empty-state">
                <span className="empty-icon">👥</span>
                <h3>Users Management</h3>
                <p>User management features coming soon.</p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default Admin
