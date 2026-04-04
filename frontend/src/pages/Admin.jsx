import { useState, useContext, useEffect } from 'react'
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import { useDialog } from '../context/DialogContext'
import { FALLBACK_PRODUCT_IMAGE, getProductImageUrl } from '../utils/image'
import api from '../services/api'
import './Admin.css'

const ANALYTICS_COLORS = ['#ff9f6e', '#38bdf8', '#34d399', '#f472b6', '#fbbf24', '#818cf8', '#fb7185', '#22d3ee']

const formatCurrency = (val) => `$${parseFloat(val || 0).toFixed(2)}`

const formatTeamRoleLabel = (roleName) => {
  const key = String(roleName || '').toLowerCase()
  if (key === 'super_admin') return 'Super Admin'
  if (key === 'delivery_man') return 'Delivery Man'
  if (key === 'buyer' || key === 'user') return 'Buyer'
  return 'Admin'
}

const compactNumber = (value) => {
  const num = Number(value || 0)
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return `${num}`
}

const buildTrendLabelLines = (name, maxCharsPerLine = 12, maxLines = 3) => {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ['Product']

  const lines = []
  let current = ''

  words.forEach((word) => {
    const candidate = current ? `${current} ${word}` : word
    if (candidate.length <= maxCharsPerLine) {
      current = candidate
      return
    }

    if (current) lines.push(current)
    current = word
  })

  if (current) lines.push(current)

  if (lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines)
    const last = trimmed[maxLines - 1]
    trimmed[maxLines - 1] = `${last.slice(0, Math.max(3, maxCharsPerLine - 3))}...`
    return trimmed
  }

  return lines
}

function Admin() {
  const { user, logout, isAuthenticated } = useContext(AuthContext)
  const { confirmDialog, promptDialog } = useDialog()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const editProductId = searchParams.get('edit')
  
  const [activeTab, setActiveTab] = useState('dashboard')
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddProduct, setShowAddProduct] = useState(false)
  const [showAddCategory, setShowAddCategory] = useState(false)
  const [productImageFiles, setProductImageFiles] = useState([])
  const [productImagePreviews, setProductImagePreviews] = useState([])
  const [categoryImageFile, setCategoryImageFile] = useState(null)
  const [categoryImagePreview, setCategoryImagePreview] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)

  // ── Order management state ───────────────────────────────────────────
  const [orderStatusFilter, setOrderStatusFilter] = useState('all')
  const [orderSearch, setOrderSearch] = useState('')
  const [expandedOrderId, setExpandedOrderId] = useState(null)
  const [orderDetail, setOrderDetail] = useState(null)
  const [loadingOrderDetail, setLoadingOrderDetail] = useState(false)
  const [updatingOrderStatus, setUpdatingOrderStatus] = useState(null)
  const [returnRequests, setReturnRequests] = useState([])
  const [returnActionLoading, setReturnActionLoading] = useState(null)
  const [returnApprovalModal, setReturnApprovalModal] = useState(null)
  const [returnApprovalMessage, setReturnApprovalMessage] = useState('')
  const [adminNotifications, setAdminNotifications] = useState([])
  const [deliveryMenWorkload, setDeliveryMenWorkload] = useState([])
  const [ordersPendingAssignment, setOrdersPendingAssignment] = useState([])
  const [returnsPendingAssignment, setReturnsPendingAssignment] = useState([])
  const [deliveryAssignmentsLoading, setDeliveryAssignmentsLoading] = useState(false)
  const [deliveryAssignmentsError, setDeliveryAssignmentsError] = useState('')
  const [assignmentSelections, setAssignmentSelections] = useState({ order: {}, return: {} })
  const [assigningRef, setAssigningRef] = useState('')
  const [activeAssignmentTarget, setActiveAssignmentTarget] = useState({ type: 'order', id: null })
  
  // ── Product management state ─────────────────────────────────────────
  const [productSpecs, setProductSpecs] = useState({})
  const [specTemplates, setSpecTemplates] = useState({})
  const [currentSpecFields, setCurrentSpecFields] = useState([])
  const [customSpecKey, setCustomSpecKey] = useState('')
  const [customSpecValue, setCustomSpecValue] = useState('')
  const [productSearch, setProductSearch] = useState('')
  const [productCategoryFilter, setProductCategoryFilter] = useState('')
  const [productSortBy, setProductSortBy] = useState('price_desc')
  const [deletingProduct, setDeletingProduct] = useState(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null)

  // ── Team management state (Super Admin) ──────────────────────────────
  const [teamMembers, setTeamMembers] = useState([])
  const [teamInvites, setTeamInvites] = useState([])
  const [teamLoading, setTeamLoading] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState('admin')
  const [sendingInvite, setSendingInvite] = useState(false)
  const [teamError, setTeamError] = useState('')
  const [teamSuccess, setTeamSuccess] = useState('')

  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    base_price: '',
    purchase_cost: '',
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
  
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalUsers: 0,
    totalRevenue: 0
  })
  const [analytics, setAnalytics] = useState({
    summary: {
      totalRevenue: 0,
      totalProfit: 0,
      totalOrders: 0,
      totalUnitsSoldAllTime: 0,
      revenueThisMonth: 0,
      profitThisMonth: 0,
      ordersThisMonth: 0,
      deliveredOrders: 0,
      averageOrderValue: 0
    },
    monthlyTrend: [],
    highDemandProducts: [],
    lowDemandProducts: [],
    monthlyCategoryShare: []
  })
  const now = new Date()
  const [showTopSoldTrendModal, setShowTopSoldTrendModal] = useState(false)
  const [topSoldTrendLoading, setTopSoldTrendLoading] = useState(false)
  const [topSoldTrendError, setTopSoldTrendError] = useState('')
  const [topSoldTrendMonth, setTopSoldTrendMonth] = useState(now.getMonth() + 1)
  const [topSoldTrendYear, setTopSoldTrendYear] = useState(now.getFullYear())
  const [topSoldTrendData, setTopSoldTrendData] = useState({ month: now.getMonth() + 1, year: now.getFullYear(), products: [] })
  const [profitTrendMonth, setProfitTrendMonth] = useState(now.getMonth() + 1)
  const [profitTrendYear, setProfitTrendYear] = useState(now.getFullYear())
  const [profitTrendLoading, setProfitTrendLoading] = useState(false)
  const [profitTrendError, setProfitTrendError] = useState('')
  const [profitTrendData, setProfitTrendData] = useState({ month: now.getMonth() + 1, year: now.getFullYear(), totalProfit: 0, days: [] })
  const [showProfitDayModal, setShowProfitDayModal] = useState(false)
  const [profitDayLoading, setProfitDayLoading] = useState(false)
  const [profitDayError, setProfitDayError] = useState('')
  const [profitDayData, setProfitDayData] = useState({ day: null, month: now.getMonth() + 1, year: now.getFullYear(), totalProfit: 0, products: [] })
  const [showCategoryTrendModal, setShowCategoryTrendModal] = useState(false)
  const [categoryTrendLoading, setCategoryTrendLoading] = useState(false)
  const [categoryTrendError, setCategoryTrendError] = useState('')
  const [categoryTrendData, setCategoryTrendData] = useState({ category: null, monthlyTrend: [] })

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
      const [productsRes, categoriesRes, ordersRes, analyticsRes, returnsRes, notificationsRes] = await Promise.all([
        api.get('/products', { params: { limit: 500, include_inactive: true } }).catch(() => ({ data: [] })),
        api.get('/categories').catch(() => ({ data: [] })),
        api.get('/orders').catch(() => ({ data: [] })),
        api.get('/admin/analytics/summary').catch(() => ({ data: null })),
        api.get('/returns/admin/requested').catch(() => ({ data: [] })),
        api.get('/notifications?limit=15').catch(() => ({ data: { notifications: [] } }))
      ])

      const productsData = productsRes.data.products || productsRes.data || []
      const categoriesData = categoriesRes.data || []
      const ordersData = ordersRes.data || []
      
      setProducts(productsData)
      setCategories(categoriesData)
      setOrders(ordersData)
      setReturnRequests(Array.isArray(returnsRes.data) ? returnsRes.data : [])
      setAdminNotifications(Array.isArray(notificationsRes.data?.notifications) ? notificationsRes.data.notifications : [])
      
      const totalRevenue = ordersData.reduce(
        (sum, order) => sum + parseFloat(order.total_amount || 0), 0
      )
      
      const totalProductsInStock = productsData.reduce(
        (sum, product) => sum + parseInt(product.stock_quantity || 0), 0
      )
      
      setStats({
        totalProducts: totalProductsInStock,
        totalOrders: ordersData.length,
        totalUsers: 0,
        totalRevenue
      })

      if (analyticsRes.data) {
        setAnalytics(analyticsRes.data)
      }
    } catch (error) {
      console.error('Error fetching admin data:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchTopSoldTrend = async (month, year) => {
    setTopSoldTrendLoading(true)
    setTopSoldTrendError('')
    try {
      const response = await api.get('/admin/analytics/top-sold-products-trend', {
        params: { month, year }
      })
      setTopSoldTrendData(response.data || { month, year, products: [] })
    } catch (error) {
      setTopSoldTrendError(error.response?.data?.message || 'Failed to load product sales trend.')
      setTopSoldTrendData({ month, year, products: [] })
    } finally {
      setTopSoldTrendLoading(false)
    }
  }

  const fetchMonthlyProfitTrend = async (month, year) => {
    setProfitTrendLoading(true)
    setProfitTrendError('')
    try {
      const response = await api.get('/admin/analytics/monthly-profit-trend', {
        params: { month, year }
      })
      setProfitTrendData(response.data || { month, year, totalProfit: 0, days: [] })
    } catch (error) {
      setProfitTrendError(error.response?.data?.message || 'Failed to load monthly profit trend.')
      setProfitTrendData({ month, year, totalProfit: 0, days: [] })
    } finally {
      setProfitTrendLoading(false)
    }
  }

  const fetchCategoryTrend = async (categoryId) => {
    setCategoryTrendLoading(true)
    setCategoryTrendError('')
    try {
      const response = await api.get(`/admin/analytics/category-monthly-trend/${categoryId}`)
      setCategoryTrendData(response.data || { category: null, monthlyTrend: [] })
    } catch (error) {
      setCategoryTrendError(error.response?.data?.message || 'Failed to load category sales trend.')
      setCategoryTrendData({ category: null, monthlyTrend: [] })
    } finally {
      setCategoryTrendLoading(false)
    }
  }

  const fetchProfitProductsByDay = async (day) => {
    setProfitDayLoading(true)
    setProfitDayError('')
    try {
      const response = await api.get('/admin/analytics/profit-products-by-day', {
        params: { day, month: profitTrendMonth, year: profitTrendYear }
      })
      setProfitDayData(response.data || { day, month: profitTrendMonth, year: profitTrendYear, totalProfit: 0, products: [] })
      setShowProfitDayModal(true)
    } catch (error) {
      setProfitDayError(error.response?.data?.message || 'Failed to load day-wise product profits.')
      setProfitDayData({ day, month: profitTrendMonth, year: profitTrendYear, totalProfit: 0, products: [] })
      setShowProfitDayModal(true)
    } finally {
      setProfitDayLoading(false)
    }
  }

  const openCategoryTrendModal = (categoryId) => {
    setShowCategoryTrendModal(true)
    fetchCategoryTrend(categoryId)
  }

  const openTopSoldTrendModal = () => {
    setShowTopSoldTrendModal(true)
  }

  useEffect(() => {
    if (!showTopSoldTrendModal) return
    fetchTopSoldTrend(topSoldTrendMonth, topSoldTrendYear)
  }, [showTopSoldTrendModal, topSoldTrendMonth, topSoldTrendYear])

  useEffect(() => {
    if (activeTab !== 'dashboard') return
    fetchMonthlyProfitTrend(profitTrendMonth, profitTrendYear)
  }, [activeTab, profitTrendMonth, profitTrendYear])

  const handleLogout = async () => {
    const confirmed = await confirmDialog('Are you sure to log out?', {
      title: 'Confirm Logout',
      cancelText: 'Cancel',
      confirmText: 'Logout'
    })
    if (!confirmed) return

    logout()
    navigate('/')
  }

  // ── Team management functions (Super Admin) ──────────────────────────
  const fetchTeamData = async () => {
    setTeamLoading(true)
    setTeamError('')
    try {
      const [membersRes, invitesRes] = await Promise.all([
        api.get('/admin/team'),
        api.get('/admin/invites')
      ])
      setTeamMembers(membersRes.data.admins || [])
      setTeamInvites(invitesRes.data.invites || [])
    } catch (err) {
      setTeamError(err.response?.data?.message || 'Failed to load team data')
    } finally {
      setTeamLoading(false)
    }
  }

  const handleSendInvite = async (e) => {
    e.preventDefault()
    setSendingInvite(true)
    setTeamError('')
    setTeamSuccess('')
    try {
      await api.post('/admin/invite', { email: inviteEmail, role: inviteRole })
      setTeamSuccess(`Invite sent to ${inviteEmail}`)
      setInviteEmail('')
      setInviteRole('admin')
      fetchTeamData()
    } catch (err) {
      setTeamError(err.response?.data?.message || 'Failed to send invite')
    } finally {
      setSendingInvite(false)
    }
  }

  const handleRevokeInvite = async (inviteId) => {
    if (!(await confirmDialog('Revoke this invite?'))) return
    try {
      await api.delete(`/admin/invite/${inviteId}`)
      setTeamSuccess('Invite revoked')
      fetchTeamData()
    } catch (err) {
      setTeamError(err.response?.data?.message || 'Failed to revoke invite')
    }
  }

  const handleChangeRole = async (userId, newRole) => {
    if (!(await confirmDialog(`Change this user's role?`))) return
    try {
      await api.put(`/admin/team/${userId}/role`, { role: newRole })
      setTeamSuccess('Role updated')
      fetchTeamData()
    } catch (err) {
      setTeamError(err.response?.data?.message || 'Failed to change role')
    }
  }
  
  const loadProductForEdit = async (productId) => {
    try {
      const response = await api.get(`/products/${productId}`)
      const product = response.data
      setNewProduct({
        product_id: product.product_id,
        name: product.name,
        description: product.description || '',
        base_price: product.base_price,
        purchase_cost: product.purchase_cost ?? '',
        discount_percentage: product.discount_percentage || 0,
        stock_quantity: product.stock_quantity,
        category_id: product.category_id,
        brand: product.brand || '',
        model: product.model || '',
        image_url: product.image_url || ''
      })
      // Load existing specifications into the spec editor
      const specs = product.specifications || {}
      setProductSpecs(specs)
      // Load the spec template for this category
      if (product.category_id) {
        await loadSpecTemplate(product.category_id)
      }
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
    const files = Array.from(e.target.files)
    if (files.length === 0) return
    
    const validFiles = files.filter(file => {
      if (file.size > 5 * 1024 * 1024) {
        alert(`${file.name} exceeds 5MB limit`)
        return false
      }
      return true
    })
    
    setProductImageFiles(prev => [...prev, ...validFiles])
    
    // Generate previews for new files
    validFiles.forEach(file => {
      const reader = new FileReader()
      reader.onloadend = () => {
        setProductImagePreviews(prev => [...prev, reader.result])
      }
      reader.readAsDataURL(file)
    })
  }

  const removeProductImage = (index) => {
    setProductImageFiles(prev => prev.filter((_, i) => i !== index))
    setProductImagePreviews(prev => prev.filter((_, i) => i !== index))
  }

  // ── Specification management helpers ─────────────────────────────────

  const loadSpecTemplate = async (catId) => {
    try {
      const res = await api.get(`/products/spec-templates?category_id=${catId}`)
      const { templates, dbSpecs } = res.data
      setSpecTemplates(templates)
      // Find category name from our categories list
      const cat = categories.find(c => String(c.category_id) === String(catId))
      const catName = cat?.name || ''
      const fields = templates[catName] || []
      setCurrentSpecFields(fields)
      return { templates, fields, dbSpecs }
    } catch (error) {
      console.error('Error loading spec templates:', error)
      return { templates: {}, fields: [], dbSpecs: {} }
    }
  }

  const handleCategoryChangeForSpecs = async (e) => {
    const { value } = e.target
    handleProductChange(e)
    if (value) {
      await loadSpecTemplate(value)
    } else {
      setCurrentSpecFields([])
    }
  }

  const handleSpecChange = (key, value, type) => {
    setProductSpecs(prev => {
      const updated = { ...prev }
      if (value === '' || value === undefined) {
        delete updated[key]
      } else if (type === 'number') {
        updated[key] = parseFloat(value) || 0
      } else if (type === 'boolean') {
        updated[key] = value === 'true' || value === true
      } else {
        updated[key] = value
      }
      return updated
    })
  }

  const handleAddCustomSpec = () => {
    const key = customSpecKey.trim().toLowerCase().replace(/\s+/g, '_')
    if (!key) return
    if (productSpecs.hasOwnProperty(key)) {
      alert(`Spec "${key}" already exists`)
      return
    }
    setProductSpecs(prev => ({ ...prev, [key]: customSpecValue }))
    setCustomSpecKey('')
    setCustomSpecValue('')
  }

  const handleRemoveSpec = (key) => {
    setProductSpecs(prev => {
      const updated = { ...prev }
      delete updated[key]
      return updated
    })
  }

  const resetProductForm = () => {
    setNewProduct({ name: '', description: '', base_price: '', purchase_cost: '', discount_percentage: 0, stock_quantity: 0, category_id: '', brand: '', model: '', image_url: '' })
    setProductSpecs({})
    setCurrentSpecFields([])
    setProductImageFiles([])
    setProductImagePreviews([])
    setShowAddProduct(false)
    if (searchParams.get('edit')) navigate('/admin')
  }

  // ── Product filtering/sorting for table ──────────────────────────────

  const getFilteredProducts = () => {
    const isActiveProduct = (product) => {
      const v = product?.is_active
      return !(v === false || v === 0 || String(v).toLowerCase() === 'false')
    }

    let filtered = [...products]
    if (productCategoryFilter) {
      filtered = filtered.filter(p => String(p.category_id) === productCategoryFilter)
    }
    if (productSearch.trim()) {
      const q = productSearch.toLowerCase()
      filtered = filtered.filter(p =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.model || '').toLowerCase().includes(q) ||
        String(p.product_id).includes(q)
      )
    }
    switch (productSortBy) {
      case 'name_asc': filtered.sort((a, b) => (a.name || '').localeCompare(b.name || '')); break
      case 'name_desc': filtered.sort((a, b) => (b.name || '').localeCompare(a.name || '')); break
      case 'price_asc': filtered.sort((a, b) => parseFloat(a.base_price) - parseFloat(b.base_price)); break
      case 'price_desc': filtered.sort((a, b) => parseFloat(b.base_price) - parseFloat(a.base_price)); break
      case 'stock_low': filtered.sort((a, b) => (a.stock_quantity || 0) - (b.stock_quantity || 0)); break
      case 'stock_high': filtered.sort((a, b) => (b.stock_quantity || 0) - (a.stock_quantity || 0)); break
      case 'active_only':
        filtered = filtered.filter(isActiveProduct)
        filtered.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
        break
      case 'inactive_only':
        filtered = filtered.filter(p => !isActiveProduct(p))
        filtered.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
        break
      case 'newest': default: filtered.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)); break
    }
    return filtered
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
  
  const handleAddProduct = async (e) => {
    e.preventDefault()
    setUploadingImage(true)
    try {
      // Upload multiple images if files are selected
      let imageUrls = []
      if (productImageFiles.length > 0) {
        const formData = new FormData()
        productImageFiles.forEach(file => formData.append('images', file))
        try {
          const uploadRes = await api.post('/upload/product/multiple', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          })
          imageUrls = uploadRes.data.imageUrls || []
        } catch {
          // Fallback: upload one by one
          for (const file of productImageFiles) {
            const url = await uploadImage(file, 'product')
            imageUrls.push(url)
          }
        }
      }
      
      const productData = {
        name: newProduct.name,
        description: newProduct.description,
        base_price: parseFloat(newProduct.base_price),
        purchase_cost: parseFloat(newProduct.purchase_cost) || 0,
        discount_percentage: parseFloat(newProduct.discount_percentage) || 0,
        stock_quantity: parseInt(newProduct.stock_quantity) || 0,
        category_id: parseInt(newProduct.category_id) || null,
        brand: newProduct.brand,
        model: newProduct.model,
        image_url: imageUrls[0] || newProduct.image_url || null,
        image_urls: imageUrls.length > 0 ? imageUrls : undefined,
        specifications: Object.keys(productSpecs).length > 0 ? productSpecs : null
      }
      
      // Check if editing or adding new product
      if (newProduct.product_id) {
        await api.put(`/products/${newProduct.product_id}`, productData)
        alert('Product updated successfully!')
      } else {
        await api.post('/products', productData)
        alert('Product added successfully!')
      }
      
      resetProductForm()
      fetchAdminData()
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
      alert('Category added successfully!')
    } catch (error) {
      console.error('Error adding category:', error)
      alert('Failed to add category. Please try again.')
    } finally {
      setUploadingImage(false)
    }
  }
  
  const handleDeleteProduct = async (productId, mode = 'soft') => {
    setDeletingProduct(productId)
    try {
      const endpoint = mode === 'hard' ? `/products/${productId}?hard=true` : `/products/${productId}`
      const res = await api.delete(endpoint)
      fetchAdminData()
      setShowDeleteConfirm(null)
      alert(res.data?.message || 'Product deleted successfully!')
    } catch (error) {
      console.error('Error deleting product:', error)
      const msg = error.response?.data?.message || 'Failed to delete product.'
      alert(msg)
    } finally {
      setDeletingProduct(null)
    }
  }

  const handleDeleteCategory = async (categoryId) => {
    if (!(await confirmDialog('Are you sure you want to delete this category?'))) return
    try {
      await api.delete(`/categories/${categoryId}`)
      fetchAdminData()
      alert('Category deleted successfully!')
    } catch (error) {
      console.error('Error deleting category:', error)
      alert('Failed to delete category.')
    }
  }  
  const handleToggleProductActive = async (productId, currentIsActive) => {
    try {
      await api.put(`/products/${productId}`, { is_active: !currentIsActive })
      fetchAdminData()
    } catch (error) {
      console.error('Error toggling product status:', error)
      alert('Failed to update product status')
    }
  }

  // ── Order management handlers ──────────────────────────────────────────

  const handleViewOrder = async (orderId) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null)
      setOrderDetail(null)
      return
    }
    setExpandedOrderId(orderId)
    setLoadingOrderDetail(true)
    try {
      const res = await api.get(`/orders/${orderId}`)
      setOrderDetail(res.data)
    } catch (error) {
      console.error('Error fetching order detail:', error)
      alert('Failed to load order details')
      setExpandedOrderId(null)
    } finally {
      setLoadingOrderDetail(false)
    }
  }

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    setUpdatingOrderStatus(orderId)
    try {
      await api.put(`/orders/${orderId}/status`, { order_status: newStatus })
      // Refresh orders list
      const ordersRes = await api.get('/orders').catch(() => ({ data: [] }))
      setOrders(ordersRes.data || [])
      // Refresh detail if expanded
      if (expandedOrderId === orderId) {
        const res = await api.get(`/orders/${orderId}`)
        setOrderDetail(res.data)
      }
    } catch (error) {
      console.error('Error updating order status:', error)
      alert(error.response?.data?.message || 'Failed to update order status')
    } finally {
      setUpdatingOrderStatus(null)
    }
  }

  const handleResolveReturn = async (returnRow, action) => {
    if (action === 'replace_product') {
      setReturnApprovalMessage('Replacement approved. We are preparing your replacement item. No delivery charge will be applied.')
      setReturnApprovalModal(returnRow)
      return
    }

    const defaultMessage = action === 'cancel_delivery'
      ? 'Sorry for the inconvenience. We approved your return and initiated refund.'
      : 'Replacement approved. We are preparing your replacement item.'

    const adminMessage = await promptDialog('Write message to buyer:', defaultMessage)
    if (adminMessage === null) return

    setReturnActionLoading(returnRow.return_id)
    try {
      await api.put(`/returns/${returnRow.return_id}/admin-action`, {
        action,
        admin_message: adminMessage
      })

      const [returnsRes, ordersRes, notificationsRes] = await Promise.all([
        api.get('/returns/admin/requested').catch(() => ({ data: [] })),
        api.get('/orders').catch(() => ({ data: [] })),
        api.get('/notifications?limit=15').catch(() => ({ data: { notifications: [] } }))
      ])

      setReturnRequests(Array.isArray(returnsRes.data) ? returnsRes.data : [])
      setOrders(ordersRes.data || [])
      setAdminNotifications(Array.isArray(notificationsRes.data?.notifications) ? notificationsRes.data.notifications : [])
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to resolve return request')
    } finally {
      setReturnActionLoading(null)
    }
  }

  const closeReturnApprovalModal = () => {
    setReturnApprovalModal(null)
    setReturnApprovalMessage('')
  }

  const submitReturnReplacementApproval = async () => {
    if (!returnApprovalModal) return

    const itemList = Array.isArray(returnApprovalModal.items) ? returnApprovalModal.items : []
    const selectedItems = itemList
      .map((item) => {
        const orderItemId = Number(item.order_item_id)
        const qty = Number(item.requested_quantity || item.max_quantity || 0)
        return { order_item_id: orderItemId, quantity: qty }
      })
      .filter((item) => Number.isFinite(item.order_item_id) && item.quantity > 0)

    if (itemList.length > 0 && selectedItems.length === 0) {
      alert('No valid requested return quantities were found for this request.')
      return
    }

    setReturnActionLoading(returnApprovalModal.return_id)
    try {
      await api.put(`/returns/${returnApprovalModal.return_id}/admin-action`, {
        action: 'replace_product',
        admin_message: returnApprovalMessage.trim() || 'Replacement approved. No delivery charge will be applied.',
        selected_items: selectedItems
      })

      closeReturnApprovalModal()

      const [returnsRes, ordersRes, notificationsRes] = await Promise.all([
        api.get('/returns/admin/requested').catch(() => ({ data: [] })),
        api.get('/orders').catch(() => ({ data: [] })),
        api.get('/notifications?limit=15').catch(() => ({ data: { notifications: [] } }))
      ])

      setReturnRequests(Array.isArray(returnsRes.data) ? returnsRes.data : [])
      setOrders(ordersRes.data || [])
      setAdminNotifications(Array.isArray(notificationsRes.data?.notifications) ? notificationsRes.data.notifications : [])
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to approve replacement return')
    } finally {
      setReturnActionLoading(null)
    }
  }

  const fetchDeliveryAssignmentsData = async () => {
    setDeliveryAssignmentsLoading(true)
    setDeliveryAssignmentsError('')
    try {
      const [workloadRes, pendingOrdersRes, pendingReturnsRes] = await Promise.all([
        api.get('/orders/admin/delivery-men-workload').catch(() => ({ data: [] })),
        api.get('/orders/admin/pending-assignment-orders').catch(() => ({ data: [] })),
        api.get('/returns/admin/pending-assignment-returns').catch(() => ({ data: [] }))
      ])

      setDeliveryMenWorkload(Array.isArray(workloadRes.data) ? workloadRes.data : [])
      const pendingOrders = Array.isArray(pendingOrdersRes.data) ? pendingOrdersRes.data : []
      const pendingReturns = Array.isArray(pendingReturnsRes.data) ? pendingReturnsRes.data : []

      setOrdersPendingAssignment(pendingOrders)
      setReturnsPendingAssignment(pendingReturns)

      setActiveAssignmentTarget((prev) => {
        if (!prev?.id) {
          if (pendingOrders.length > 0) return { type: 'order', id: pendingOrders[0].order_id }
          if (pendingReturns.length > 0) return { type: 'return', id: pendingReturns[0].return_id }
          return { type: 'order', id: null }
        }

        if (prev.type === 'order') {
          const stillExists = pendingOrders.some((row) => Number(row.order_id) === Number(prev.id))
          if (stillExists) return prev
          if (pendingOrders.length > 0) return { type: 'order', id: pendingOrders[0].order_id }
          if (pendingReturns.length > 0) return { type: 'return', id: pendingReturns[0].return_id }
          return { type: 'order', id: null }
        }

        const stillExists = pendingReturns.some((row) => Number(row.return_id) === Number(prev.id))
        if (stillExists) return prev
        if (pendingReturns.length > 0) return { type: 'return', id: pendingReturns[0].return_id }
        if (pendingOrders.length > 0) return { type: 'order', id: pendingOrders[0].order_id }
        return { type: 'order', id: null }
      })
    } catch (error) {
      console.error('Error fetching delivery assignment data:', error)
      setDeliveryAssignmentsError('Failed to load delivery assignments')
    } finally {
      setDeliveryAssignmentsLoading(false)
    }
  }

  const handleAssignmentSelection = (type, itemId, value) => {
    setAssignmentSelections(prev => ({
      ...prev,
      [type]: {
        ...prev[type],
        [itemId]: value
      }
    }))
  }

  const handleAssignOrder = async (orderId, deliveryPersonId) => {
    const selectedDeliveryId = Number.isFinite(Number(deliveryPersonId))
      ? parseInt(deliveryPersonId, 10)
      : parseInt(assignmentSelections.order[orderId], 10)
    if (!Number.isFinite(selectedDeliveryId)) {
      alert('Please choose a delivery man first.')
      return
    }

    const ref = `order-${orderId}`
    setAssigningRef(ref)
    try {
      await api.put(`/orders/admin/${orderId}/assign-delivery`, { delivery_person_id: selectedDeliveryId })
      await Promise.all([fetchAdminData(), fetchDeliveryAssignmentsData()])
      alert('Delivery man assigned successfully.')
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to assign order')
    } finally {
      setAssigningRef('')
    }
  }

  const handleAssignReturn = async (returnId, deliveryPersonId) => {
    const selectedDeliveryId = Number.isFinite(Number(deliveryPersonId))
      ? parseInt(deliveryPersonId, 10)
      : parseInt(assignmentSelections.return[returnId], 10)
    if (!Number.isFinite(selectedDeliveryId)) {
      alert('Please choose a delivery man first.')
      return
    }

    const ref = `return-${returnId}`
    setAssigningRef(ref)
    try {
      await api.put(`/returns/admin/${returnId}/assign-delivery`, { delivery_person_id: selectedDeliveryId })
      await Promise.all([fetchAdminData(), fetchDeliveryAssignmentsData()])
      alert('Delivery man assigned successfully.')
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to assign return')
    } finally {
      setAssigningRef('')
    }
  }

  const getFilteredOrders = () => {
    let filtered = orders
    if (orderStatusFilter !== 'all') {
      filtered = filtered.filter(o => o.order_status === orderStatusFilter)
    }
    if (orderSearch.trim()) {
      const q = orderSearch.toLowerCase()
      filtered = filtered.filter(o =>
        String(o.order_id).includes(q) ||
        (o.customer_name || '').toLowerCase().includes(q) ||
        (o.email || '').toLowerCase().includes(q)
      )
    }
    return filtered
  }

  const getOrderStatusCounts = () => {
    const counts = { all: orders.length }
    for (const o of orders) {
      counts[o.order_status] = (counts[o.order_status] || 0) + 1
    }
    return counts
  }

  const STATUS_FLOW = ['pending', 'processing', 'shipped', 'delivered', 'completed']
  const STATUS_OPTIONS = ['pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled']

  const formatDate = (d) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

  const maxTrendRevenue = Math.max(...analytics.monthlyTrend.map(m => m.revenue || 0), 1)
  const totalCategoryUnits = analytics.monthlyCategoryShare.reduce((sum, c) => sum + (c.units_sold || 0), 0)
  const profitDays = Array.isArray(profitTrendData.days) ? profitTrendData.days : []
  const maxProfitValue = Math.max(...profitDays.map((d) => Math.abs(Number(d.profit || 0))), 1)
  const monthOptions = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' }
  ]
  const currentYear = now.getFullYear()
  const yearOptions = Array.from({ length: 5 }, (_, idx) => currentYear - idx)

  const trendProducts = Array.isArray(topSoldTrendData.products) ? topSoldTrendData.products.slice(0, 6) : []
  const trendMaxSold = Math.max(...trendProducts.map((p) => Number(p.sold_quantity || 0)), 1)
  const lineChartWidth = 680
  const lineChartHeight = 320
  const linePaddingX = 56
  const linePaddingTop = 24
  const linePaddingBottom = 96
  const chartInnerWidth = lineChartWidth - linePaddingX * 2
  const chartInnerHeight = lineChartHeight - linePaddingTop - linePaddingBottom
  const trendPoints = trendProducts.map((product, idx) => {
    const x = trendProducts.length <= 1
      ? linePaddingX + chartInnerWidth / 2
      : linePaddingX + (idx * chartInnerWidth) / (trendProducts.length - 1)
    const y = linePaddingTop + chartInnerHeight - (Number(product.sold_quantity || 0) / trendMaxSold) * chartInnerHeight
    return { ...product, x, y }
  })
  const trendPolyline = trendPoints.map((point) => `${point.x},${point.y}`).join(' ')
  const categoryTrendMonthly = Array.isArray(categoryTrendData.monthlyTrend) ? categoryTrendData.monthlyTrend : []
  const categoryTrendMaxSold = Math.max(...categoryTrendMonthly.map((m) => Number(m.units_sold || 0)), 1)
  const categoryChartWidth = 720
  const categoryChartHeight = 340
  const categoryPaddingX = 56
  const categoryPaddingTop = 20
  const categoryPaddingBottom = 66
  const categoryInnerWidth = categoryChartWidth - categoryPaddingX * 2
  const categoryInnerHeight = categoryChartHeight - categoryPaddingTop - categoryPaddingBottom
  const categoryTrendPoints = categoryTrendMonthly.map((point, idx) => {
    const x = categoryTrendMonthly.length <= 1
      ? categoryPaddingX + categoryInnerWidth / 2
      : categoryPaddingX + (idx * categoryInnerWidth) / (categoryTrendMonthly.length - 1)
    const y = categoryPaddingTop + categoryInnerHeight - (Number(point.units_sold || 0) / categoryTrendMaxSold) * categoryInnerHeight
    return { ...point, x, y }
  })
  const categoryTrendPolyline = categoryTrendPoints.map((point) => `${point.x},${point.y}`).join(' ')

  const categoryPieSegments = (() => {
    if (!analytics.monthlyCategoryShare.length || totalCategoryUnits === 0) return []
    let cumulative = 0
    return analytics.monthlyCategoryShare.map((category, index) => {
      const share = (category.units_sold || 0) / totalCategoryUnits
      const start = cumulative
      cumulative += share
      return {
        ...category,
        share,
        start,
        end: cumulative,
        color: ANALYTICS_COLORS[index % ANALYTICS_COLORS.length]
      }
    })
  })()

  const describePath = (cx, cy, r, start, end) => {
    const startAngle = 2 * Math.PI * start - Math.PI / 2
    const endAngle = 2 * Math.PI * end - Math.PI / 2
    const x1 = cx + r * Math.cos(startAngle)
    const y1 = cy + r * Math.sin(startAngle)
    const x2 = cx + r * Math.cos(endAngle)
    const y2 = cy + r * Math.sin(endAngle)
    const largeArcFlag = end - start > 0.5 ? 1 : 0
    return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`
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
            <span className="admin-badge">{user?.is_super_admin ? 'Super Admin' : 'Administrator'}</span>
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
              className={`nav-item ${activeTab === 'delivery-assignments' ? 'active' : ''}`}
              onClick={() => { setActiveTab('delivery-assignments'); fetchDeliveryAssignmentsData() }}
            >
              <span className="icon">🚚</span>
              Delivery Assignments
            </button>
            {user?.is_super_admin && (
              <button 
                className={`nav-item ${activeTab === 'team' ? 'active' : ''}`}
                onClick={() => { setActiveTab('team'); fetchTeamData() }}
              >
                <span className="icon">👥</span>
                Team
              </button>
            )}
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
                    <h3>{formatCurrency(analytics.summary.totalRevenue || stats.totalRevenue)}</h3>
                    <p>Total Revenue</p>
                  </div>
                </div>
              </div>

              <div className="analytics-kpi-grid">
                <div className="analytics-kpi-card">
                  <p>This Month Revenue</p>
                  <h3>{formatCurrency(analytics.summary.revenueThisMonth)}</h3>
                </div>
                <div className="analytics-kpi-card">
                  <p>This Month Profit</p>
                  <h3>{formatCurrency(analytics.summary.profitThisMonth)}</h3>
                </div>
                <div className="analytics-kpi-card">
                  <p>This Month Orders</p>
                  <h3>{analytics.summary.ordersThisMonth || 0}</h3>
                </div>
                <div className="analytics-kpi-card">
                  <p>Delivered Orders</p>
                  <h3>{analytics.summary.deliveredOrders || 0}</h3>
                </div>
                <div className="analytics-kpi-card">
                  <p>Avg Order Value</p>
                  <h3>{formatCurrency(analytics.summary.averageOrderValue)}</h3>
                </div>
              </div>

              <div className="analytics-grid analytics-grid-top">
                <section className="analytics-card">
                  <div className="analytics-card-header">
                    <h2>Monthly Earnings Trend</h2>
                    <span>Last 6 months</span>
                  </div>
                  <div className="mini-bar-chart">
                    {analytics.monthlyTrend.map((point, idx) => {
                      const heightPercent = Math.max(8, Math.round((point.revenue / maxTrendRevenue) * 100))
                      return (
                        <div key={idx} className="bar-col" title={`${point.label}: ${formatCurrency(point.revenue)} / ${point.orders} orders`}>
                          <div className="bar-wrap">
                            <div className="bar-fill" style={{ height: `${heightPercent}%` }}></div>
                          </div>
                          <span className="bar-value">{compactNumber(point.revenue)}</span>
                          <span className="bar-label">{point.label.split(' ')[0]}</span>
                        </div>
                      )
                    })}
                  </div>
                </section>

                <section className="analytics-card">
                  <div className="analytics-card-header">
                    <h2>Sold Products by Category</h2>
                    <span>This month</span>
                  </div>
                  {categoryPieSegments.length > 0 ? (
                    <div className="pie-layout">
                      <svg viewBox="0 0 220 220" className="pie-chart" aria-label="Category sales pie chart">
                        {categoryPieSegments.map((segment, idx) => (
                          <path
                            key={idx}
                            d={describePath(110, 110, 95, segment.start, segment.end)}
                            fill={segment.color}
                            stroke="var(--bg-primary)"
                            strokeWidth="2"
                            className="pie-clickable-segment"
                            onClick={() => openCategoryTrendModal(segment.category_id)}
                          />
                        ))}
                        <circle cx="110" cy="110" r="48" fill="var(--card-bg)" />
                        <text x="110" y="104" textAnchor="middle" className="pie-center-main">{analytics.summary.totalUnitsSoldAllTime || 0}</text>
                        <text x="110" y="126" textAnchor="middle" className="pie-center-sub">Units</text>
                      </svg>
                      <div className="pie-legend">
                        {categoryPieSegments.map((segment, idx) => (
                          <button key={idx} className="legend-item legend-item-button" onClick={() => openCategoryTrendModal(segment.category_id)} type="button">
                            <span className="legend-dot" style={{ backgroundColor: segment.color }}></span>
                            <span className="legend-name">{segment.name}</span>
                            <span className="legend-value">{segment.units_sold}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="no-data">No category sales in this month yet.</p>
                  )}
                </section>
              </div>

              <div className="analytics-grid analytics-grid-profit-row">
                <section className="analytics-card analytics-card-full-width">
                  <div className="analytics-card-header">
                    <h2>Monthly Profit Trend</h2>
                    <span>{monthOptions.find((m) => m.value === profitTrendMonth)?.label} {profitTrendYear}</span>
                  </div>
                  <div className="profit-trend-controls">
                    <select className="product-filter-select" value={profitTrendMonth} onChange={(e) => setProfitTrendMonth(Number(e.target.value))}>
                      {monthOptions.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                    <select className="product-filter-select" value={profitTrendYear} onChange={(e) => setProfitTrendYear(Number(e.target.value))}>
                      {yearOptions.map((year) => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>
                  {profitTrendLoading ? (
                    <p className="no-data">Loading monthly profit trend...</p>
                  ) : profitTrendError ? (
                    <p className="no-data" style={{ color: '#b91c1c' }}>{profitTrendError}</p>
                  ) : (
                    <>
                      <div className="profit-trend-summary">
                        <span>Total Profit:</span>
                        <strong>{formatCurrency(profitTrendData.totalProfit || 0)}</strong>
                      </div>
                      <div className="profit-chart-scroll">
                        <div className="profit-bar-chart">
                          {profitDays.map((point, idx) => {
                            const raw = Number(point.profit || 0)
                            const pct = Math.max(6, Math.round((Math.abs(raw) / maxProfitValue) * 100))
                            const dayValue = Number.isFinite(Number(point.day)) ? Number(point.day) : (idx + 1)
                            const dayLabel = point.label || `Day ${dayValue}`
                            return (
                              <div
                                key={idx}
                                className="profit-bar-col clickable"
                                title={`${dayLabel}: ${formatCurrency(raw)} profit`}
                                onClick={() => fetchProfitProductsByDay(dayValue)}
                              >
                                <div className="profit-bar-wrap">
                                  <div
                                    className={`profit-bar-fill ${raw >= 0 ? 'positive' : 'negative'}`}
                                    style={{ height: `${pct}%` }}
                                  ></div>
                                </div>
                                <span className="profit-bar-label">{dayValue}</span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </section>
              </div>

              <div className="analytics-grid demand-grid">
                <section className="analytics-card">
                  <div className="analytics-card-header">
                    <h2>High Demand Products</h2>
                    <span>Based on last 30 days</span>
                  </div>
                  <div className="trend-modal-trigger-row">
                    <button type="button" className="btn btn-outline btn-sm" onClick={openTopSoldTrendModal}>
                      View Monthly Product Trend
                    </button>
                  </div>
                  <div className="demand-list">
                    {analytics.highDemandProducts.length > 0 ? analytics.highDemandProducts.map(product => (
                      <div key={product.product_id} className="demand-item">
                        <div>
                          <p className="demand-name">{product.name}</p>
                          <p className="demand-meta">{product.brand || 'N/A'} • Stock {product.stock_quantity}</p>
                        </div>
                        <div className="demand-metric positive">{product.sold_30d} sold</div>
                      </div>
                    )) : <p className="no-data">No demand data available.</p>}
                  </div>
                </section>

                <section className="analytics-card">
                  <div className="analytics-card-header">
                    <h2>Low Demand Products</h2>
                    <span>Good candidates for offers</span>
                  </div>
                  <div className="demand-list">
                    {analytics.lowDemandProducts.length > 0 ? analytics.lowDemandProducts.map(product => (
                      <div key={product.product_id} className="demand-item">
                        <div>
                          <p className="demand-name">{product.name}</p>
                          <p className="demand-meta">{product.brand || 'N/A'} • Stock {product.stock_quantity}</p>
                        </div>
                        <div className="demand-metric negative">{product.sold_30d} sold</div>
                      </div>
                    )) : <p className="no-data">No low demand data available.</p>}
                  </div>
                </section>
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
                <div>
                  <h1>Products Management</h1>
                  <div className="product-header-stats">
                    <span className="header-stat"><strong>{products.length}</strong> total products</span>
                    <span className="header-stat"><strong>{products.filter(p => p.stock_quantity > 0).length}</strong> in stock</span>
                    <span className="header-stat"><strong>{products.filter(p => p.discount_percentage > 0).length}</strong> on sale</span>
                  </div>
                </div>
                <button className="btn btn-primary" onClick={() => { resetProductForm(); setShowAddProduct(true) }}>
                  ➕ Add Product
                </button>
              </div>

              {/* Product Filters Bar */}
              <div className="product-controls">
                <div className="product-search-bar">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
                  <input
                    type="text"
                    placeholder="Search by name, brand, model, or ID..."
                    value={productSearch}
                    onChange={e => setProductSearch(e.target.value)}
                  />
                  {productSearch && <button className="search-clear" onClick={() => setProductSearch('')}>✕</button>}
                </div>
                <select className="product-filter-select" value={productCategoryFilter} onChange={e => setProductCategoryFilter(e.target.value)}>
                  <option value="">All Categories</option>
                  {categories.map(cat => (
                    <option key={cat.category_id} value={cat.category_id}>{cat.name}</option>
                  ))}
                </select>
                <select className="product-filter-select" value={productSortBy} onChange={e => setProductSortBy(e.target.value)}>
                  <option value="price_asc">Price Ascending</option>
                  <option value="price_desc">Price Descending</option>
                  <option value="stock_low">Quantity Ascending</option>
                  <option value="stock_high">Quantity Descending</option>
                  <option value="active_only">Active Products</option>
                  <option value="inactive_only">Inactive Products</option>
                </select>
              </div>

              {/* ══════════ Add/Edit Product Modal ══════════ */}
              {showAddProduct && (
                <div className="modal-overlay" onClick={resetProductForm}>
                  <div className="modal product-modal" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                      <h2>{newProduct.product_id ? '✏️ Edit Product' : '➕ Add New Product'}</h2>
                      <button className="close-btn" onClick={resetProductForm}>✕</button>
                    </div>
                    <form className="add-form product-form" onSubmit={handleAddProduct}>
                      {/* ── Basic Info Section ── */}
                      <div className="form-section">
                        <h3 className="form-section-title">📋 Basic Information</h3>
                        <div className="form-row">
                          <div className="form-group">
                            <label>Product Name *</label>
                            <input type="text" name="name" value={newProduct.name} onChange={handleProductChange} placeholder="Enter product name" required />
                          </div>
                          <div className="form-group">
                            <label>Category *</label>
                            <select name="category_id" value={newProduct.category_id} onChange={handleCategoryChangeForSpecs} required>
                              <option value="">Select Category</option>
                              {categories.map(cat => (
                                <option key={cat.category_id} value={cat.category_id}>{cat.name}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div className="form-group">
                          <label>Description</label>
                          <textarea name="description" value={newProduct.description} onChange={handleProductChange} placeholder="Enter product description" rows="3" />
                        </div>
                        <div className="form-row">
                          <div className="form-group">
                            <label>Brand</label>
                            <input type="text" name="brand" value={newProduct.brand} onChange={handleProductChange} placeholder="e.g., AMD, Intel, NVIDIA" />
                          </div>
                          <div className="form-group">
                            <label>Model</label>
                            <input type="text" name="model" value={newProduct.model} onChange={handleProductChange} placeholder="e.g., RTX 4090" />
                          </div>
                        </div>
                      </div>

                      {/* ── Pricing & Inventory Section ── */}
                      <div className="form-section">
                        <h3 className="form-section-title">💰 Pricing & Inventory</h3>
                        <div className="form-row form-row-4">
                          <div className="form-group">
                            <label>Base Price ($) *</label>
                            <input type="number" name="base_price" value={newProduct.base_price} onChange={handleProductChange} placeholder="0.00" step="0.01" min="0" required />
                          </div>
                          <div className="form-group">
                            <label>Purchase Cost ($)</label>
                            <input type="number" name="purchase_cost" value={newProduct.purchase_cost} onChange={handleProductChange} placeholder="0.00" step="0.01" min="0" />
                          </div>
                          <div className="form-group">
                            <label>Discount (%)</label>
                            <input type="number" name="discount_percentage" value={newProduct.discount_percentage} onChange={handleProductChange} placeholder="0" min="0" max="100" />
                          </div>
                          <div className="form-group">
                            <label>Stock Quantity</label>
                            <input type="number" name="stock_quantity" value={newProduct.stock_quantity} onChange={handleProductChange} placeholder="0" min="0" />
                          </div>
                        </div>
                        {newProduct.base_price > 0 && newProduct.discount_percentage > 0 && (
                          <div className="price-preview">
                            <span className="original-price">${parseFloat(newProduct.base_price).toFixed(2)}</span>
                            <span className="arrow">→</span>
                            <span className="final-price">${(parseFloat(newProduct.base_price) * (1 - parseFloat(newProduct.discount_percentage) / 100)).toFixed(2)}</span>
                            <span className="savings-tag">Save {newProduct.discount_percentage}%</span>
                          </div>
                        )}
                        {Number(newProduct.base_price) > 0 && Number(newProduct.purchase_cost) >= 0 && (
                          <div className="price-preview profit-preview">
                            <span className="original-price">Cost ${Number(newProduct.purchase_cost).toFixed(2)}</span>
                            <span className="arrow">|</span>
                            <span className="final-price">Profit ${Math.max(0, Number(newProduct.base_price) - Number(newProduct.purchase_cost)).toFixed(2)}</span>
                            <span className="savings-tag">at base price</span>
                          </div>
                        )}
                      </div>

                      {/* ── Specifications Section (JSONB) ── */}
                      <div className="form-section spec-section">
                        <h3 className="form-section-title">
                          🔧 Technical Specifications
                          <span className="spec-count-badge">{Object.keys(productSpecs).length} specs</span>
                        </h3>
                        {!newProduct.category_id && (
                          <p className="spec-hint">Select a category to see suggested specification fields.</p>
                        )}

                        {/* Template-driven fields */}
                        {currentSpecFields.length > 0 && (
                          <div className="spec-template-fields">
                            {currentSpecFields.map(field => (
                              <div key={field.key} className="spec-field">
                                <label>{field.label}</label>
                                {field.type === 'select' ? (
                                  <select
                                    value={productSpecs[field.key] ?? ''}
                                    onChange={e => handleSpecChange(field.key, e.target.value, 'text')}
                                  >
                                    <option value="">— Select —</option>
                                    {field.options.map(opt => (
                                      <option key={opt} value={opt}>{opt}</option>
                                    ))}
                                  </select>
                                ) : field.type === 'boolean' ? (
                                  <select
                                    value={productSpecs[field.key] === true ? 'true' : productSpecs[field.key] === false ? 'false' : ''}
                                    onChange={e => handleSpecChange(field.key, e.target.value, 'boolean')}
                                  >
                                    <option value="">— Select —</option>
                                    <option value="true">Yes</option>
                                    <option value="false">No</option>
                                  </select>
                                ) : (
                                  <input
                                    type={field.type === 'number' ? 'number' : 'text'}
                                    value={productSpecs[field.key] ?? ''}
                                    onChange={e => handleSpecChange(field.key, e.target.value, field.type)}
                                    placeholder={field.placeholder || ''}
                                    step={field.step || (field.type === 'number' ? '1' : undefined)}
                                  />
                                )}
                                {productSpecs[field.key] !== undefined && (
                                  <button type="button" className="spec-clear-btn" title="Clear" onClick={() => handleRemoveSpec(field.key)}>✕</button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Custom/extra specs not in the template */}
                        {(() => {
                          const templateKeys = new Set(currentSpecFields.map(f => f.key))
                          const extraSpecs = Object.entries(productSpecs).filter(([k]) => !templateKeys.has(k))
                          if (extraSpecs.length === 0) return null
                          return (
                            <div className="extra-specs">
                              <h4 className="extra-specs-label">Custom Specifications</h4>
                              {extraSpecs.map(([key, val]) => (
                                <div key={key} className="spec-field custom-spec">
                                  <label>{key.replace(/_/g, ' ')}</label>
                                  <input
                                    type="text"
                                    value={typeof val === 'boolean' ? (val ? 'true' : 'false') : val}
                                    onChange={e => handleSpecChange(key, e.target.value, 'text')}
                                  />
                                  <button type="button" className="spec-clear-btn" title="Remove" onClick={() => handleRemoveSpec(key)}>✕</button>
                                </div>
                              ))}
                            </div>
                          )
                        })()}

                        {/* Add custom spec row */}
                        <div className="add-custom-spec">
                          <input
                            type="text"
                            placeholder="Key (e.g., warranty)"
                            value={customSpecKey}
                            onChange={e => setCustomSpecKey(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddCustomSpec())}
                          />
                          <input
                            type="text"
                            placeholder="Value"
                            value={customSpecValue}
                            onChange={e => setCustomSpecValue(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddCustomSpec())}
                          />
                          <button type="button" className="btn btn-sm btn-outline" onClick={handleAddCustomSpec} disabled={!customSpecKey.trim()}>
                            + Add
                          </button>
                        </div>

                        {/* JSONB preview */}
                        {Object.keys(productSpecs).length > 0 && (
                          <details className="json-preview">
                            <summary>View JSONB Data ({Object.keys(productSpecs).length} keys)</summary>
                            <pre>{JSON.stringify(productSpecs, null, 2)}</pre>
                          </details>
                        )}
                      </div>

                      {/* ── Product Images ── */}
                      <div className="form-section">
                        <h3 className="form-section-title">🖼️ Product Images</h3>
                        <div className="image-upload-container">
                          <input type="file" id="product-image-input" accept="image/*" multiple onChange={handleProductImageChange} style={{ display: 'none' }} />
                          <label htmlFor="product-image-input" className="image-upload-button">📷 Choose Images</label>
                          
                          {/* Multiple image previews */}
                          {productImagePreviews.length > 0 && (
                            <div className="image-previews-grid">
                              {productImagePreviews.map((preview, index) => (
                                <div key={index} className="image-preview">
                                  <img src={preview} alt={`Preview ${index + 1}`} />
                                  {index === 0 && <span className="primary-badge">Primary</span>}
                                  <button type="button" className="remove-image" onClick={() => removeProductImage(index)}>✕</button>
                                </div>
                              ))}
                            </div>
                          )}
                          
                          {/* Current product image (when editing and no new files selected) */}
                          {productImagePreviews.length === 0 && newProduct.image_url && (
                            <div className="image-preview">
                              <img src={newProduct.image_url} alt="Current" />
                              <span className="image-label">Current image</span>
                            </div>
                          )}
                          <small>Max size: 5MB per file. Up to 10 images. Supported: JPG, PNG, GIF, WEBP. First image = primary.</small>
                        </div>
                      </div>
                      
                      <div className="modal-actions">
                        <button type="button" className="btn btn-secondary" onClick={resetProductForm}>Cancel</button>
                        <button type="submit" className="btn btn-primary" disabled={uploadingImage}>
                          {uploadingImage ? 'Saving...' : (newProduct.product_id ? '💾 Update Product' : '➕ Add Product')}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* ══════════ Delete Confirmation Modal ══════════ */}
              {showDeleteConfirm && (
                <div className="modal-overlay" onClick={() => setShowDeleteConfirm(null)}>
                  <div className="modal delete-modal" onClick={e => e.stopPropagation()}>
                    <div className="modal-header">
                      <h2>🗑️ Delete Product</h2>
                      <button className="close-btn" onClick={() => setShowDeleteConfirm(null)}>✕</button>
                    </div>
                    <div className="delete-body">
                      <p className="delete-product-name">"{showDeleteConfirm.name}"</p>
                      <p className="delete-warning">This action will deactivate the product. It will no longer appear in the store but order history will be preserved.</p>
                      <div className="delete-actions">
                        <button className="btn btn-secondary" onClick={() => setShowDeleteConfirm(null)} disabled={!!deletingProduct}>Cancel</button>
                        <button
                          className="btn btn-danger"
                          onClick={() => handleDeleteProduct(showDeleteConfirm.product_id, 'soft')}
                          disabled={!!deletingProduct}
                        >
                          {deletingProduct === showDeleteConfirm.product_id ? 'Deleting...' : '🗑️ Deactivate'}
                        </button>
                        <button
                          className="btn btn-danger-outline"
                          onClick={() => handleDeleteProduct(showDeleteConfirm.product_id, 'hard')}
                          disabled={!!deletingProduct}
                          title="Permanently remove (only if no active orders reference it)"
                        >
                          ⚠️ Permanently Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ══════════ Products Table ══════════ */}
              {(() => {
                const filteredProducts = getFilteredProducts()
                return (
                  <div className="products-table">
                    {filteredProducts.length > 0 ? (
                      <>
                        <div className="table-info">
                          Showing <strong>{filteredProducts.length}</strong> of {products.length} products
                        </div>
                        <table>
                          <thead>
                            <tr>
                              <th>ID</th>
                              <th>Product</th>
                              <th>Category</th>
                              <th>Price</th>
                              <th>Discount</th>
                              <th>Stock</th>
                              <th>Status</th>
                              <th>Specs</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredProducts.map(product => (
                              <tr key={product.product_id} className={!product.is_active ? 'inactive-row' : ''}>
                                <td className="id-cell">#{product.product_id}</td>
                                <td>
                                  <div className="product-name-cell">
                                    <img
                                      src={getProductImageUrl(product)}
                                      alt=""
                                      className="product-thumb"
                                      onError={(e) => { e.currentTarget.src = FALLBACK_PRODUCT_IMAGE }}
                                    />
                                    <div>
                                      <span className="product-name-text">{product.name}</span>
                                      {product.brand && <span className="product-brand-text">{product.brand} {product.model || ''}</span>}
                                    </div>
                                  </div>
                                </td>
                                <td><span className="category-tag">{product.category_name || '—'}</span></td>
                                <td>
                                  <div className="price-cell">
                                    <span className="base-price">${parseFloat(product.base_price).toFixed(2)}</span>
                                    {product.final_price && parseFloat(product.final_price) < parseFloat(product.base_price) && (
                                      <span className="discounted-price">${parseFloat(product.final_price).toFixed(2)}</span>
                                    )}
                                  </div>
                                </td>
                                <td>
                                  {product.discount_percentage > 0 ? (
                                    <span className="discount-tag">{product.discount_percentage}% OFF</span>
                                  ) : '—'}
                                </td>
                                <td>
                                  <span className={`stock-badge ${product.stock_quantity > 10 ? 'in-stock' : product.stock_quantity > 0 ? 'low-stock' : 'out-of-stock'}`}>
                                    {product.stock_quantity}
                                  </span>
                                </td>
                                <td>
                                  <span className={`status-badge ${product.is_active ? 'active' : 'inactive'}`}>
                                    {product.is_active ? 'Active' : 'Inactive'}
                                  </span>
                                </td>
                                <td>
                                  {product.specifications ? (
                                    <span className="spec-badge" title={JSON.stringify(product.specifications, null, 2)}>
                                      {Object.keys(product.specifications).length} specs
                                    </span>
                                  ) : <span className="no-spec">—</span>}
                                </td>
                                <td>
                                  <div className="product-actions">
                                    <button
                                      className={`action-btn-sm ${product.is_active ? 'deactivate' : 'activate'}`}
                                      title={product.is_active ? 'Deactivate' : 'Reactivate'}
                                      onClick={() => handleToggleProductActive(product.product_id, product.is_active)}
                                    >
                                      {product.is_active ? '🔴' : '🟢'}
                                    </button>
                                    <button className="action-btn-sm edit" title="Edit" onClick={() => loadProductForEdit(product.product_id)}>✏️</button>
                                    <button className="action-btn-sm delete" title="Delete" onClick={() => setShowDeleteConfirm(product)}>🗑️</button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </>
                    ) : products.length > 0 ? (
                      <div className="empty-state">
                        <span className="empty-icon">🔍</span>
                        <h3>No matches</h3>
                        <p>No products match your current filters.</p>
                        <button className="btn btn-secondary" onClick={() => { setProductSearch(''); setProductCategoryFilter('') }}>Clear Filters</button>
                      </div>
                    ) : (
                      <div className="empty-state">
                        <span className="empty-icon">📦</span>
                        <h3>No Products Yet</h3>
                        <p>Start by adding your first product.</p>
                        <button className="btn btn-primary" onClick={() => setShowAddProduct(true)}>Add Product</button>
                      </div>
                    )}
                  </div>
                )
              })()}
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
                <div className="order-header-stats">
                  <span className="header-stat">
                    <strong>{orders.length}</strong> total orders
                  </span>
                  <span className="header-stat">
                    <strong>{formatCurrency(orders.reduce((s, o) => s + parseFloat(o.total_amount || 0), 0))}</strong> revenue
                  </span>
                </div>
              </div>

              <div className="order-detail-panel" style={{ marginBottom: '16px' }}>
                <h3 style={{ marginBottom: '12px' }}>Requested Returns</h3>
                {returnRequests.length === 0 ? (
                  <p className="no-items">No return requests found.</p>
                ) : (
                  <div className="return-history-list">
                    {returnRequests.map((ret) => (
                      <div key={ret.return_id} className="return-history-item">
                        <p><strong>Return #{ret.return_id}</strong> for Order #{ret.order_id} ({ret.order_tracking_id || 'No tracking'})</p>
                        <p><strong>Buyer:</strong> {ret.buyer_name || 'N/A'} ({ret.buyer_email || 'No email'})</p>
                        <p><strong>Status:</strong> {ret.return_status}</p>
                        {ret.customer_message && <p><strong>Buyer Message:</strong> {ret.customer_message}</p>}
                        {ret.admin_message && <p><strong>Admin Message:</strong> {ret.admin_message}</p>}
                        {(() => {
                          const status = String(ret.return_status || '').toLowerCase()

                          if (status === 'delivered_to_admin') {
                            return (
                              <div className="status-actions" style={{ marginTop: '10px' }}>
                                <button
                                  className="btn btn-outline btn-sm"
                                  onClick={() => handleResolveReturn(ret, 'cancel_delivery')}
                                  disabled={returnActionLoading === ret.return_id}
                                >
                                  {returnActionLoading === ret.return_id ? 'Working...' : 'Cancel Delivery + Refund + Apology'}
                                </button>
                                <button
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleResolveReturn(ret, 'replace_product')}
                                  disabled={returnActionLoading === ret.return_id}
                                >
                                  {returnActionLoading === ret.return_id ? 'Working...' : 'Approve Replacement Delivery (if stock)'}
                                </button>
                              </div>
                            )
                          }

                          if (['requested', 'in_review'].includes(status)) {
                            return (
                              <p className="status-help" style={{ marginTop: '10px' }}>
                                Assign a delivery person first. Sorry/Replace options will be available after return reaches admin.
                              </p>
                            )
                          }

                          if (['assigned', 'pickup_in_progress'].includes(status)) {
                            return (
                              <p className="status-help" style={{ marginTop: '10px' }}>
                                Delivery pickup is in progress. Sorry/Replace options will appear after delivery to admin.
                              </p>
                            )
                          }

                          if (status === 'replacement_assigned') {
                            return (
                              <p className="status-help" style={{ marginTop: '10px' }}>
                                Replacement is assigned to delivery man. Waiting for pickup and delivery to customer.
                              </p>
                            )
                          }

                          if (status === 'replacement_pending_assignment') {
                            return (
                              <p className="status-help" style={{ marginTop: '10px' }}>
                                Replacement approved. Assign a delivery man from Delivery Assignments to start replacement delivery.
                              </p>
                            )
                          }

                          if (status === 'replacement_pickup_in_progress') {
                            return (
                              <p className="status-help" style={{ marginTop: '10px' }}>
                                Replacement has been picked by delivery man and is in transit to customer.
                              </p>
                            )
                          }

                          if (status === 'replacement_delivered') {
                            return (
                              <p className="status-help" style={{ marginTop: '10px' }}>
                                Waiting for customer confirmation from Orders page.
                              </p>
                            )
                          }

                          return null
                        })()}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Status filter tabs */}
              {(() => {
                const counts = getOrderStatusCounts()
                return (
                  <div className="order-status-tabs">
                    {['all', ...STATUS_OPTIONS].map(status => (
                      <button
                        key={status}
                        className={`order-status-tab ${orderStatusFilter === status ? 'active' : ''} ${status !== 'all' ? status : ''}`}
                        onClick={() => setOrderStatusFilter(status)}
                      >
                        {status === 'all' ? 'All Orders' : status.charAt(0).toUpperCase() + status.slice(1)}
                        {counts[status] > 0 && <span className="tab-count">{counts[status]}</span>}
                      </button>
                    ))}
                  </div>
                )
              })()}

              {/* Search bar */}
              <div className="order-search-bar">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input
                  type="text"
                  placeholder="Search by order ID, customer name, or email…"
                  value={orderSearch}
                  onChange={e => setOrderSearch(e.target.value)}
                />
                {orderSearch && (
                  <button className="search-clear" onClick={() => setOrderSearch('')}>✕</button>
                )}
              </div>

              {/* Orders list */}
              <div className="orders-list">
                {(() => {
                  const filtered = getFilteredOrders()
                  if (filtered.length === 0) {
                    return (
                      <div className="empty-state">
                        <span className="empty-icon">🛒</span>
                        <h3>{orders.length === 0 ? 'No Orders Yet' : 'No Matching Orders'}</h3>
                        <p>{orders.length === 0
                          ? 'Orders will appear here once customers start purchasing.'
                          : 'Try adjusting your filters or search query.'}</p>
                      </div>
                    )
                  }
                  return (
                    <div className="orders-table">
                      <table>
                        <thead>
                          <tr>
                            <th style={{ width: '36px' }}></th>
                            <th>Order</th>
                            <th>Date</th>
                            <th>Customer</th>
                            <th>Items</th>
                            <th>Total</th>
                            <th>Payment</th>
                            <th>Status</th>
                            <th>Delivery</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filtered.map(order => (
                            <>
                              <tr key={order.order_id} className={`order-row ${expandedOrderId === order.order_id ? 'expanded' : ''}`}>
                                <td>
                                  <button
                                    className={`expand-btn ${expandedOrderId === order.order_id ? 'open' : ''}`}
                                    onClick={() => handleViewOrder(order.order_id)}
                                    title="View details"
                                  >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                      <polyline points="6 9 12 15 18 9"/>
                                    </svg>
                                  </button>
                                </td>
                                <td>
                                  <strong>#{order.order_id}</strong>
                                  <div className="customer-email">{order.order_tracking_id || `OBS-${String(order.order_id).padStart(8, '0')}`}</div>
                                </td>
                                <td className="date-cell">{new Date(order.created_at).toLocaleDateString()}</td>
                                <td>
                                  <div className="customer-cell">
                                    <span className="customer-name">{order.customer_name || 'N/A'}</span>
                                    <span className="customer-email">{order.email || ''}</span>
                                  </div>
                                </td>
                                <td>{order.item_count || order.total_items_qty || '–'}</td>
                                <td className="total-cell">
                                  <strong>{formatCurrency(order.total_amount)}</strong>
                                  {order.order_value_category && (
                                    <span className={`value-tag ${order.order_value_category.toLowerCase().replace(' ', '-')}`}>
                                      {order.order_value_category}
                                    </span>
                                  )}
                                </td>
                                <td>
                                  <span className={`payment-badge ${order.payment_status || 'pending'}`}>
                                    {order.payment_method === 'cash_on_delivery' ? 'COD' : (order.payment_method || 'N/A')}
                                  </span>
                                </td>
                                <td>
                                  <span className={`status-badge ${order.order_status}`}>
                                    {order.order_status}
                                  </span>
                                </td>
                                <td>{order.delivery_person_name || 'Unassigned'}</td>
                                <td>
                                  <div className="order-actions">
                                    <button
                                      className="action-btn-sm view"
                                      title="View details"
                                      onClick={() => handleViewOrder(order.order_id)}
                                    >👁️</button>
                                  </div>
                                </td>
                              </tr>

                              {/* Expanded detail row */}
                              {expandedOrderId === order.order_id && (
                                <tr key={`detail-${order.order_id}`} className="order-detail-row">
                                  <td colSpan="10">
                                    {loadingOrderDetail ? (
                                      <div className="detail-loading">
                                        <div className="spinner-sm"></div>
                                        <span>Loading order details…</span>
                                      </div>
                                    ) : orderDetail ? (
                                      <div className="order-detail-panel">
                                        <div className="detail-grid">
                                          {/* Order Info */}
                                          <div className="detail-section">
                                            <h4>Order Information</h4>
                                            <div className="detail-fields">
                                              <div className="detail-field">
                                                <label>Order ID</label>
                                                <span>#{orderDetail.order_id}</span>
                                              </div>
                                              <div className="detail-field">
                                                <label>Tracking ID</label>
                                                <span>{orderDetail.order_tracking_id || `OBS-${String(orderDetail.order_id).padStart(8, '0')}`}</span>
                                              </div>
                                              <div className="detail-field">
                                                <label>Placed</label>
                                                <span>{formatDate(orderDetail.created_at)}</span>
                                              </div>
                                              <div className="detail-field">
                                                <label>Priority</label>
                                                <span className={`priority-tag ${(orderDetail.priority_level || orderDetail.priority || '').toLowerCase().replace(' ', '-')}`}>
                                                  {orderDetail.priority_level || orderDetail.priority || 'Normal'}
                                                </span>
                                              </div>
                                              <div className="detail-field">
                                                <label>Lifecycle</label>
                                                <span>{orderDetail.lifecycle_stage || '–'}</span>
                                              </div>
                                            </div>
                                          </div>

                                          {/* Customer & Shipping */}
                                          <div className="detail-section">
                                            <h4>Shipping Details</h4>
                                            <div className="detail-fields">
                                              <div className="detail-field">
                                                <label>Recipient</label>
                                                <span>{orderDetail.shipping_name || order.customer_name || 'N/A'}</span>
                                              </div>
                                              <div className="detail-field">
                                                <label>Phone</label>
                                                <span>{orderDetail.shipping_phone || order.customer_phone || 'N/A'}</span>
                                              </div>
                                              <div className="detail-field full-width">
                                                <label>Address</label>
                                                <span>{orderDetail.full_shipping_address || 'N/A'}</span>
                                              </div>
                                            </div>
                                          </div>

                                          {/* Financial */}
                                          <div className="detail-section">
                                            <h4>Financial Summary</h4>
                                            <div className="detail-fields">
                                              <div className="detail-field">
                                                <label>Subtotal</label>
                                                <span>{formatCurrency(orderDetail.subtotal)}</span>
                                              </div>
                                              <div className="detail-field">
                                                <label>Shipping</label>
                                                <span>{formatCurrency(orderDetail.shipping_cost)}</span>
                                              </div>
                                              <div className="detail-field">
                                                <label>Delivery Fee</label>
                                                <span>{formatCurrency(orderDetail.delivery_fee)}</span>
                                              </div>
                                              <div className="detail-field">
                                                <label>Delivery Commission</label>
                                                <span>{formatCurrency(orderDetail.delivery_commission)}</span>
                                              </div>
                                              <div className="detail-field">
                                                <label>Tax</label>
                                                <span>{formatCurrency(orderDetail.tax_amount)}</span>
                                              </div>
                                              <div className="detail-field">
                                                <label>Savings</label>
                                                <span className="savings-text">{parseFloat(orderDetail.total_savings || 0) > 0 ? `-${formatCurrency(orderDetail.total_savings)}` : '$0.00'}</span>
                                              </div>
                                              <div className="detail-field total-field">
                                                <label>Total</label>
                                                <strong>{formatCurrency(orderDetail.total_amount)}</strong>
                                              </div>
                                            </div>
                                          </div>

                                          {/* Status Update */}
                                          <div className="detail-section">
                                            <h4>Update Status</h4>
                                            <div className="status-update-controls">
                                              <div className="status-timeline">
                                                {STATUS_FLOW.map((s, i) => {
                                                  const currentIdx = STATUS_FLOW.indexOf(orderDetail.order_status)
                                                  const isDone = i <= currentIdx
                                                  const isCurrent = s === orderDetail.order_status
                                                  return (
                                                    <div key={s} className={`timeline-step ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}>
                                                      <div className="step-dot" />
                                                      <span className="step-label">{s}</span>
                                                    </div>
                                                  )
                                                })}
                                              </div>
                                              {orderDetail.order_status !== 'cancelled' && orderDetail.order_status !== 'delivered' && (
                                                <div className="status-actions">
                                                  <select
                                                    className="status-select"
                                                    value={orderDetail.order_status}
                                                    onChange={e => handleUpdateOrderStatus(order.order_id, e.target.value)}
                                                    disabled={updatingOrderStatus === order.order_id}
                                                  >
                                                    {STATUS_OPTIONS.map(s => (
                                                      <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                                                    ))}
                                                  </select>
                                                  {updatingOrderStatus === order.order_id && (
                                                    <span className="updating-text">Updating…</span>
                                                  )}
                                                </div>
                                              )}
                                              {orderDetail.order_status === 'cancelled' && (
                                                <p className="status-note cancelled-note">This order has been cancelled.</p>
                                              )}
                                              {orderDetail.order_status === 'delivered' && (
                                                <p className="status-note delivered-note">Marked delivered by delivery person, waiting customer confirmation.</p>
                                              )}
                                              {orderDetail.order_status === 'completed' && (
                                                <p className="status-note delivered-note">✔ Customer confirmed handover to admin. Order is fully completed.</p>
                                              )}
                                            </div>
                                          </div>
                                        </div>

                                        {/* Order Items */}
                                        <div className="detail-items">
                                          <h4>Order Items ({Array.isArray(orderDetail.items) ? orderDetail.items.length : 0})</h4>
                                          {Array.isArray(orderDetail.items) && orderDetail.items.length > 0 ? (
                                            <div className="items-table-wrap">
                                              <table className="items-table">
                                                <thead>
                                                  <tr>
                                                    <th>Product</th>
                                                    <th>Price</th>
                                                    <th>Qty</th>
                                                    <th>Total</th>
                                                    <th>Stock</th>
                                                  </tr>
                                                </thead>
                                                <tbody>
                                                  {orderDetail.items.map((item, idx) => (
                                                    <tr key={idx}>
                                                      <td className="item-name-cell">
                                                        <img
                                                          src={getProductImageUrl(item)}
                                                          alt=""
                                                          className="item-thumb"
                                                          onError={(e) => { e.currentTarget.src = FALLBACK_PRODUCT_IMAGE }}
                                                        />
                                                        <span>{item.name}</span>
                                                      </td>
                                                      <td>{formatCurrency(item.unit_price)}</td>
                                                      <td>{item.quantity}</td>
                                                      <td><strong>{formatCurrency(item.total_price)}</strong></td>
                                                      <td>
                                                        <span className={`stock-indicator ${item.stock_status === 'In Stock' ? 'in' : 'out'}`}>
                                                          {item.stock_status}
                                                        </span>
                                                      </td>
                                                    </tr>
                                                  ))}
                                                </tbody>
                                              </table>
                                            </div>
                                          ) : (
                                            <p className="no-items">No items found for this order.</p>
                                          )}
                                        </div>
                                      </div>
                                    ) : null}
                                  </td>
                                </tr>
                              )}
                            </>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )
                })()}
              </div>
            </div>
          )}

          {/* Delivery Assignments Tab */}
          {activeTab === 'delivery-assignments' && (
            <div className="admin-orders">
              <div className="section-header">
                <h1>Delivery Assignments</h1>
                <button className="btn btn-outline" onClick={fetchDeliveryAssignmentsData}>
                  Refresh
                </button>
              </div>

              {deliveryAssignmentsError && (
                <div className="order-detail-panel" style={{ marginBottom: '16px', borderColor: '#fecaca' }}>
                  <p style={{ color: '#991b1b', margin: 0 }}>{deliveryAssignmentsError}</p>
                </div>
              )}

              <div className="assignment-summary-grid" style={{ marginBottom: '16px' }}>
                <div className="assignment-summary-card">
                  <span className="label">Pending Delivery Products</span>
                  <strong>{ordersPendingAssignment.length}</strong>
                </div>
                <div className="assignment-summary-card">
                  <span className="label">Pending Return Pickups</span>
                  <strong>{returnsPendingAssignment.length}</strong>
                </div>
                <div className="assignment-summary-card">
                  <span className="label">Available Delivery Men</span>
                  <strong>{deliveryMenWorkload.length}</strong>
                </div>
              </div>

              <div className="order-detail-panel" style={{ marginBottom: '16px' }}>
                <h3 style={{ marginBottom: '12px' }}>Pending Delivery Products</h3>
                {deliveryAssignmentsLoading ? (
                  <p className="no-items">Loading pending delivery products...</p>
                ) : ordersPendingAssignment.length === 0 ? (
                  <p className="no-items">No pending products require delivery assignment.</p>
                ) : (
                  <div className="assignment-target-grid">
                    {ordersPendingAssignment.map((row) => {
                      const isActive = activeAssignmentTarget.type === 'order' && Number(activeAssignmentTarget.id) === Number(row.order_id)
                      return (
                        <button
                          key={row.order_id}
                          className={`assignment-target-card ${isActive ? 'active' : ''}`}
                          onClick={() => setActiveAssignmentTarget({ type: 'order', id: row.order_id })}
                          type="button"
                        >
                          <strong>Order #{row.order_id}</strong>
                          <span>{row.order_tracking_id || `OBS-${String(row.order_id).padStart(8, '0')}`}</span>
                          <span>{row.customer_name || 'N/A'}</span>
                          <span>{row.city}, {row.state}</span>
                          <span className="status-chip">{row.order_status}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="order-detail-panel" style={{ marginBottom: '16px' }}>
                <h3 style={{ marginBottom: '12px' }}>Pending Return Pickups</h3>
                {returnsPendingAssignment.length === 0 ? (
                  <p className="no-items">No pending returns require assignment.</p>
                ) : (
                  <div className="assignment-target-grid">
                    {returnsPendingAssignment.map((row) => {
                      const isActive = activeAssignmentTarget.type === 'return' && Number(activeAssignmentTarget.id) === Number(row.return_id)
                      return (
                        <button
                          key={row.return_id}
                          className={`assignment-target-card ${isActive ? 'active' : ''}`}
                          onClick={() => setActiveAssignmentTarget({ type: 'return', id: row.return_id })}
                          type="button"
                        >
                          <strong>Return #{row.return_id}</strong>
                          <span>Order #{row.order_id}</span>
                          <span>{row.buyer_name || 'N/A'}</span>
                          <span>{new Date(row.requested_at).toLocaleDateString()}</span>
                          <span className="status-chip">{row.return_status}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="order-detail-panel">
                <h3 style={{ marginBottom: '12px' }}>Assign Delivery Man</h3>
                {(() => {
                  const selectedOrder = activeAssignmentTarget.type === 'order'
                    ? ordersPendingAssignment.find((row) => Number(row.order_id) === Number(activeAssignmentTarget.id))
                    : null
                  const selectedReturn = activeAssignmentTarget.type === 'return'
                    ? returnsPendingAssignment.find((row) => Number(row.return_id) === Number(activeAssignmentTarget.id))
                    : null

                  if (!selectedOrder && !selectedReturn) {
                    return <p className="no-items">Select a pending delivery or return card above to assign a delivery man.</p>
                  }

                  const refType = selectedOrder ? 'order' : 'return'
                  const refId = selectedOrder ? selectedOrder.order_id : selectedReturn.return_id

                  return (
                    <>
                      <div className="assignment-active-banner">
                        {selectedOrder
                          ? `Assigning delivery for Order #${selectedOrder.order_id}`
                          : `Assigning pickup for Return #${selectedReturn.return_id}`}
                      </div>
                      {deliveryMenWorkload.length === 0 ? (
                        <p className="no-items">No registered delivery men found.</p>
                      ) : (
                        <div className="delivery-man-card-grid">
                          {deliveryMenWorkload.map((person) => {
                            const rowRef = `${refType}-${refId}`
                            return (
                              <article key={person.user_id} className="delivery-man-card">
                                <h4>{person.first_name} {person.last_name}</h4>
                                <p>{person.email}</p>
                                <p>Pending Delivery: <strong>{person.total_pending_assignments}</strong></p>
                                <div className="delivery-man-actions">
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => {
                                      if (refType === 'order') {
                                        handleAssignOrder(refId, person.user_id)
                                      } else {
                                        handleAssignReturn(refId, person.user_id)
                                      }
                                    }}
                                    disabled={assigningRef === rowRef}
                                  >
                                    {assigningRef === rowRef ? 'Assigning...' : 'Assign Now'}
                                  </button>
                                </div>
                              </article>
                            )
                          })}
                        </div>
                      )}
                    </>
                  )
                })()}
              </div>
            </div>
          )}
          
          {/* Team Management Tab (Super Admin only) */}
          {activeTab === 'team' && user?.is_super_admin && (
            <div className="admin-users">
              <div className="section-header">
                <h1>Team Management</h1>
                <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0', fontSize: '14px' }}>
                  Invite admins and delivery personnel, and manage team roles
                </p>
              </div>

              {teamError && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px' }}>
                  {teamError}
                </div>
              )}
              {teamSuccess && (
                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px' }}>
                  {teamSuccess}
                </div>
              )}

              {/* ── Send Invite ──────────────────────────────────────── */}
              <div className="team-invite-card" style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '24px', marginBottom: '24px' }}>
                <h3 className="team-invite-title" style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: 600 }}>
                  ✉️ Send Invite
                </h3>
                <form onSubmit={handleSendInvite} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <div style={{ flex: '1 1 250px' }}>
                    <label className="team-invite-label" style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: 'var(--text-secondary)' }}>Email Address</label>
                    <input
                      className="team-invite-input"
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="colleague@example.com"
                      required
                      style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--border-color)', borderRadius: '8px', fontSize: '14px', background: 'var(--input-bg, var(--bg-primary, #fff))', color: 'var(--text-primary)' }}
                    />
                  </div>
                  <div style={{ flex: '0 0 160px' }}>
                    <label className="team-invite-label" style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: 'var(--text-secondary)' }}>Role</label>
                    <select
                      className="team-invite-input team-invite-select"
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value)}
                      style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--border-color)', borderRadius: '8px', fontSize: '14px', background: 'var(--input-bg, var(--bg-primary, #fff))', color: 'var(--text-primary)' }}
                    >
                      <option value="admin">Admin</option>
                      <option value="super_admin">Super Admin</option>
                      <option value="delivery_man">Delivery Man</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={sendingInvite}
                    className="btn btn-primary"
                    style={{ padding: '10px 24px', height: '42px', whiteSpace: 'nowrap' }}
                  >
                    {sendingInvite ? 'Sending...' : 'Send Invite'}
                  </button>
                </form>
              </div>

              {/* ── Pending Invites ──────────────────────────────────── */}
              <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '24px', marginBottom: '24px' }}>
                <h3 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: 600 }}>
                  📨 Pending Invites
                </h3>
                {teamLoading ? (
                  <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>Loading...</div>
                ) : teamInvites.filter(i => i.status === 'pending').length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: 0 }}>No pending invites.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {teamInvites.filter(i => i.status === 'pending').map(invite => (
                      <div key={invite.invite_id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'var(--bg-secondary, #f9fafb)', borderRadius: '8px', gap: '12px', flexWrap: 'wrap' }}>
                        <div>
                          <span style={{ fontWeight: 500, fontSize: '14px' }}>{invite.email}</span>
                          <span style={{ marginLeft: '8px', display: 'inline-block', background: invite.role_name === 'super_admin' ? '#fef3c7' : '#ede9fe', color: invite.role_name === 'super_admin' ? '#92400e' : '#6d28d9', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase' }}>
                            {formatTeamRoleLabel(invite.role_name)}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '13px' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>
                            Expires {new Date(invite.expires_at).toLocaleDateString()}
                          </span>
                          <span style={{ color: 'var(--text-secondary)' }}>
                            by {invite.invited_by_name}
                          </span>
                          <button
                            onClick={() => handleRevokeInvite(invite.invite_id)}
                            style={{ background: 'none', border: '1px solid #fecaca', color: '#ef4444', padding: '4px 12px', borderRadius: '6px', fontSize: '12px', cursor: 'pointer', fontWeight: 500 }}
                          >
                            Revoke
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Show accepted/expired/revoked invites collapsed */}
                {teamInvites.filter(i => i.status !== 'pending').length > 0 && (
                  <details style={{ marginTop: '16px' }}>
                    <summary style={{ color: 'var(--text-secondary)', fontSize: '13px', cursor: 'pointer' }}>
                      Past invites ({teamInvites.filter(i => i.status !== 'pending').length})
                    </summary>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                      {teamInvites.filter(i => i.status !== 'pending').map(invite => (
                        <div key={invite.invite_id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', background: 'var(--bg-secondary, #f9fafb)', borderRadius: '8px', opacity: 0.7, fontSize: '13px' }}>
                          <span>{invite.email}</span>
                          <span style={{
                            padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase',
                            background: invite.status === 'accepted' ? '#dcfce7' : invite.status === 'revoked' ? '#fef2f2' : '#f3f4f6',
                            color: invite.status === 'accepted' ? '#166534' : invite.status === 'revoked' ? '#991b1b' : '#6b7280'
                          }}>
                            {invite.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>

              {/* ── Current Team Members ─────────────────────────────── */}
              <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '24px' }}>
                <h3 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: 600 }}>
                  🛡️ Team Members
                </h3>
                {teamLoading ? (
                  <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>Loading...</div>
                ) : teamMembers.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: 0 }}>No team members found.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {teamMembers.map(member => (
                      <div key={member.user_id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: 'var(--bg-secondary, #f9fafb)', borderRadius: '8px', gap: '12px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: member.role_name === 'super_admin' ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '14px', flexShrink: 0 }}>
                            {member.first_name?.[0]}{member.last_name?.[0]}
                          </div>
                          <div>
                            <div style={{ fontWeight: 500, fontSize: '14px' }}>
                              {member.first_name} {member.last_name}
                              {member.user_id === user?.user_id && (
                                <span style={{ marginLeft: '6px', fontSize: '11px', color: 'var(--text-secondary)' }}>(you)</span>
                              )}
                            </div>
                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{member.email}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                            Joined {new Date(member.created_at).toLocaleDateString()}
                          </span>
                          {member.user_id === user?.user_id ? (
                            <span style={{
                              display: 'inline-block', padding: '4px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 600,
                              background: member.role_name === 'super_admin' ? '#fef3c7' : '#ede9fe',
                              color: member.role_name === 'super_admin' ? '#92400e' : '#6d28d9',
                              textTransform: 'uppercase'
                            }}>
                              {formatTeamRoleLabel(member.role_name)}
                            </span>
                          ) : (
                            <select
                              className="team-role-select"
                              value={member.role_name}
                              onChange={(e) => handleChangeRole(member.user_id, e.target.value)}
                              style={{ padding: '4px 10px', border: '1px solid var(--border-color)', borderRadius: '6px', fontSize: '12px', background: 'var(--input-bg, var(--bg-primary, #fff))', color: 'var(--text-primary)', cursor: 'pointer' }}
                            >
                              <option value="buyer">Buyer (demote)</option>
                              <option value="admin">Admin</option>
                              <option value="super_admin">Super Admin</option>
                              <option value="delivery_man">Delivery Man</option>
                            </select>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {returnApprovalModal && (
            <div className="modal-overlay" onClick={closeReturnApprovalModal}>
              <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <h2>Approve Replacement Delivery</h2>
                  <button className="close-btn" onClick={closeReturnApprovalModal}>✕</button>
                </div>

                <div className="add-form" style={{ paddingTop: '4px' }}>
                  <p style={{ margin: '0 0 8px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                    Return #{returnApprovalModal.return_id} for Order #{returnApprovalModal.order_id}
                  </p>
                  <p style={{ margin: '0 0 8px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                    Buyer: {returnApprovalModal.buyer_name || 'N/A'} ({returnApprovalModal.buyer_email || 'No email'})
                  </p>
                  <p style={{ margin: '0 0 14px', color: '#166534', fontSize: '13px', fontWeight: 600 }}>
                    Customer delivery charge will be waived for this replacement.
                  </p>

                  {Array.isArray(returnApprovalModal.items) && returnApprovalModal.items.length > 0 ? (
                    <div className="return-approval-items">
                      {returnApprovalModal.items.map((item, idx) => {
                        const orderItemId = Number(item.order_item_id)
                        const maxQty = Number(item.max_quantity || 1)
                        return (
                          <div key={`${orderItemId}-${idx}`} className="return-approval-item-row">
                            <div>
                              <strong>{item.product_name || 'Product'}</strong>
                              <div className="muted">
                                Purchased qty: {Number(item.purchased_quantity || 0)} | Returned qty: {maxQty}
                              </div>
                              <div className="muted">
                                Unit price: {formatCurrency(Number(item.unit_price || 0))} | Line total: {formatCurrency(Number(item.line_total || 0))}
                              </div>
                              <div className="muted">
                                Current stock: {Number(item.current_stock || 0)}
                              </div>
                            </div>
                            <div>
                              <div className="status-select" style={{ minWidth: '110px', textAlign: 'center', paddingTop: '10px', paddingBottom: '10px' }}>
                                Qty: {maxQty}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="no-items" style={{ marginBottom: '12px' }}>No item-level return rows found. Existing replacement fallback logic will be used.</p>
                  )}

                  <div className="form-group" style={{ marginTop: '12px' }}>
                    <label>Message to Buyer</label>
                    <textarea
                      rows="3"
                      value={returnApprovalMessage}
                      onChange={(e) => setReturnApprovalMessage(e.target.value)}
                      placeholder="Write approval message"
                    />
                  </div>

                  <div className="modal-actions">
                    <button type="button" className="btn btn-secondary" onClick={closeReturnApprovalModal}>Cancel</button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={submitReturnReplacementApproval}
                      disabled={returnActionLoading === returnApprovalModal.return_id}
                    >
                      {returnActionLoading === returnApprovalModal.return_id ? 'Approving...' : 'Approve & Assign Replacement Delivery'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {showTopSoldTrendModal && (
            <div className="modal-overlay" onClick={() => setShowTopSoldTrendModal(false)}>
              <div className="modal product-trend-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <h2>Top Sold Products Trend</h2>
                  <button className="close-btn" onClick={() => setShowTopSoldTrendModal(false)}>✕</button>
                </div>

                <div className="add-form" style={{ paddingTop: '12px' }}>
                  <div className="trend-controls-row">
                    <div className="trend-control-item">
                      <label>Month</label>
                      <select className="product-filter-select" value={topSoldTrendMonth} onChange={(e) => setTopSoldTrendMonth(Number(e.target.value))}>
                        {monthOptions.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="trend-control-item">
                      <label>Year</label>
                      <select className="product-filter-select" value={topSoldTrendYear} onChange={(e) => setTopSoldTrendYear(Number(e.target.value))}>
                        {yearOptions.map((year) => (
                          <option key={year} value={year}>{year}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="top-sold-trend-chart-wrap">
                    {topSoldTrendLoading ? (
                      <div className="trend-empty-state">
                        <p className="no-items">Loading product sales trend...</p>
                      </div>
                    ) : topSoldTrendError ? (
                      <div className="trend-empty-state">
                        <p className="no-items" style={{ color: '#b91c1c' }}>{topSoldTrendError}</p>
                      </div>
                    ) : trendProducts.length === 0 ? (
                      <div className="trend-empty-state">
                        <p className="no-items">No product sales found for selected month.</p>
                      </div>
                    ) : (
                      <>
                        <svg viewBox={`0 0 ${lineChartWidth} ${lineChartHeight}`} className="top-sold-trend-chart" aria-label="Top sold products trend chart">
                          <line x1={linePaddingX} y1={linePaddingTop} x2={linePaddingX} y2={lineChartHeight - linePaddingBottom} className="trend-axis-line" strokeWidth="1.5" />
                          <line x1={linePaddingX} y1={lineChartHeight - linePaddingBottom} x2={lineChartWidth - linePaddingX} y2={lineChartHeight - linePaddingBottom} className="trend-axis-line" strokeWidth="1.5" />

                          {[0.25, 0.5, 0.75, 1].map((mark) => {
                            const y = linePaddingTop + chartInnerHeight - mark * chartInnerHeight
                            return (
                              <g key={mark}>
                                <line x1={linePaddingX} y1={y} x2={lineChartWidth - linePaddingX} y2={y} className="trend-grid-line" strokeWidth="1" strokeDasharray="4 6" />
                                <text x={linePaddingX - 8} y={y + 4} textAnchor="end" className="trend-y-label">{Math.round(trendMaxSold * mark)}</text>
                              </g>
                            )
                          })}

                          <polyline fill="none" stroke="#0ea5e9" strokeWidth="3" points={trendPolyline} />

                          {trendPoints.map((point, idx) => {
                            const labelLines = buildTrendLabelLines(point.name)
                            const baseY = lineChartHeight - 34
                            return (
                              <g key={`${point.product_id}-${idx}`}>
                                <circle cx={point.x} cy={point.y} r="4.5" fill="#0ea5e9" />
                                <text x={point.x} y={baseY} textAnchor="middle" className="trend-x-label">
                                  {labelLines.map((line, lineIdx) => (
                                    <tspan key={`${point.product_id}-${lineIdx}`} x={point.x} dy={lineIdx === 0 ? 0 : 12}>{line}</tspan>
                                  ))}
                                </text>
                                <text x={point.x} y={point.y - 10} textAnchor="middle" className="trend-point-value">
                                  {point.sold_quantity}
                                </text>
                              </g>
                            )
                          })}
                        </svg>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {showProfitDayModal && (
            <div className="modal-overlay" onClick={() => setShowProfitDayModal(false)}>
              <div className="modal product-trend-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <h2>Profit Details for Day {profitDayData.day}</h2>
                  <button className="close-btn" onClick={() => setShowProfitDayModal(false)}>✕</button>
                </div>

                <div className="add-form" style={{ paddingTop: '12px' }}>
                  <div className="profit-day-summary">
                    <p>
                      {monthOptions.find((m) => m.value === Number(profitDayData.month))?.label || 'Selected Month'} {profitDayData.year}
                    </p>
                    <strong>Total Profit: {formatCurrency(profitDayData.totalProfit || 0)}</strong>
                  </div>

                  {profitDayLoading ? (
                    <p className="no-items">Loading product profits...</p>
                  ) : profitDayError ? (
                    <p className="no-items" style={{ color: '#b91c1c' }}>{profitDayError}</p>
                  ) : !Array.isArray(profitDayData.products) || profitDayData.products.length === 0 ? (
                    <p className="no-items">No product-level profit records found for this day.</p>
                  ) : (
                    <div className="profit-day-table-wrap">
                      <table className="profit-day-table">
                        <thead>
                          <tr>
                            <th>Product</th>
                            <th>Qty</th>
                            <th>Revenue</th>
                            <th>Cost</th>
                            <th>Profit</th>
                            <th>Margin</th>
                          </tr>
                        </thead>
                        <tbody>
                          {profitDayData.products.map((row, idx) => {
                            const rowProfit = Number(row.profit || 0)
                            return (
                              <tr key={`${row.product_id}-${idx}`}>
                                <td className="profit-day-product-cell">{row.product_name || `Product #${row.product_id}`}</td>
                                <td>{Number(row.total_quantity || 0)}</td>
                                <td>{formatCurrency(row.revenue || 0)}</td>
                                <td>{formatCurrency(row.cost || 0)}</td>
                                <td className={rowProfit >= 0 ? 'profit-positive' : 'profit-negative'}>{formatCurrency(rowProfit)}</td>
                                <td>{Number(row.margin_pct || 0).toFixed(2)}%</td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {showCategoryTrendModal && (
            <div className="modal-overlay" onClick={() => setShowCategoryTrendModal(false)}>
              <div className="modal product-trend-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <h2>
                    {categoryTrendData?.category?.name
                      ? `${categoryTrendData.category.name} Monthly Sales Trend`
                      : 'Category Monthly Sales Trend'}
                  </h2>
                  <button className="close-btn" onClick={() => setShowCategoryTrendModal(false)}>✕</button>
                </div>

                <div className="add-form" style={{ paddingTop: '12px' }}>
                  <div className="top-sold-trend-chart-wrap">
                    {categoryTrendLoading ? (
                      <div className="trend-empty-state">
                        <p className="no-items">Loading category sales trend...</p>
                      </div>
                    ) : categoryTrendError ? (
                      <div className="trend-empty-state">
                        <p className="no-items" style={{ color: '#b91c1c' }}>{categoryTrendError}</p>
                      </div>
                    ) : categoryTrendMonthly.length === 0 ? (
                      <div className="trend-empty-state">
                        <p className="no-items">No monthly sales data found for this category.</p>
                      </div>
                    ) : (
                      <svg viewBox={`0 0 ${categoryChartWidth} ${categoryChartHeight}`} className="top-sold-trend-chart" aria-label="Category monthly sales trend chart">
                        <line x1={categoryPaddingX} y1={categoryPaddingTop} x2={categoryPaddingX} y2={categoryChartHeight - categoryPaddingBottom} className="trend-axis-line" strokeWidth="1.5" />
                        <line x1={categoryPaddingX} y1={categoryChartHeight - categoryPaddingBottom} x2={categoryChartWidth - categoryPaddingX} y2={categoryChartHeight - categoryPaddingBottom} className="trend-axis-line" strokeWidth="1.5" />

                        {[0.25, 0.5, 0.75, 1].map((mark) => {
                          const y = categoryPaddingTop + categoryInnerHeight - mark * categoryInnerHeight
                          return (
                            <g key={mark}>
                              <line x1={categoryPaddingX} y1={y} x2={categoryChartWidth - categoryPaddingX} y2={y} className="trend-grid-line" strokeWidth="1" strokeDasharray="4 6" />
                              <text x={categoryPaddingX - 8} y={y + 4} textAnchor="end" className="trend-y-label">{Math.round(categoryTrendMaxSold * mark)}</text>
                            </g>
                          )
                        })}

                        <polyline fill="none" stroke="#0ea5e9" strokeWidth="3" points={categoryTrendPolyline} />

                        {categoryTrendPoints.map((point, idx) => (
                          <g key={`${point.label}-${idx}`}>
                            <circle cx={point.x} cy={point.y} r="4.5" fill="#0ea5e9" />
                            <text x={point.x} y={categoryChartHeight - 30} textAnchor="middle" className="trend-x-label">
                              {(point.label || '').split(' ')[0]}
                            </text>
                            <text x={point.x} y={point.y - 10} textAnchor="middle" className="trend-point-value">
                              {point.units_sold}
                            </text>
                          </g>
                        ))}
                      </svg>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default Admin
