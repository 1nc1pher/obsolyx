import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000
})

// ── Request interceptor: attach Bearer token automatically ──────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('obsolyx-token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ── Response interceptor: network errors + session expiry ───────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 429) {
      error.message = error.response?.data?.message || error.response?.data?.error || 'Too many requests. Please wait a moment and try again.'
    }
    if (error.code === 'ERR_NETWORK') {
      error.message = 'Cannot connect to server. Please make sure the backend is running.'
    }
    // Auto-logout on 401 from non-auth routes (expired / invalid token)
    if (error.response?.status === 401) {
      const url = error.config?.url || ''
      const isAuthRoute = url.includes('/users/login') || url.includes('/users/register')
      if (!isAuthRoute) {
        localStorage.removeItem('obsolyx-token')
        localStorage.removeItem('obsolyx-user')
        localStorage.removeItem('obsolyx-cart')
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
          window.location.href = '/login?session=expired'
        }
      }
    }
    if (!error.message) {
      error.message = error.response?.data?.message || error.response?.data?.error || 'Request failed'
    }
    return Promise.reject(error)
  }
)

// ── Service helpers ─────────────────────────────────────────────────────────

export const productService = {
  getAllProducts: (params = {}) => api.get('/products', { params }),
  getProductById: (id) => api.get(`/products/${id}`),
  getFeatured: () => api.get('/products/featured'),
  getFilters: (params = {}) => api.get('/products/filters', { params }),
  search: (query) => api.get('/products/search', { params: { q: query } }),
  createProduct: (data) => api.post('/products', data),
  updateProduct: (id, data) => api.put(`/products/${id}`, data),
  deleteProduct: (id) => api.delete(`/products/${id}`)
}

export const categoryService = {
  getAll: () => api.get('/categories'),
  getById: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  remove: (id) => api.delete(`/categories/${id}`)
}

export const cartService = {
  getCart: () => api.get('/cart'),
  addItem: (productId, quantity) => api.post('/cart', { product_id: productId, quantity }),
  updateItem: (productId, quantity) => api.put(`/cart/${productId}`, { quantity }),
  removeItem: (productId) => api.delete(`/cart/${productId}`),
  clearCart: () => api.delete('/cart')
}

export const orderService = {
  createOrder: (data) => api.post('/orders/create', data),
  getOrderById: (id) => api.get(`/orders/${id}`),
  getUserOrders: () => api.get('/orders/my-orders'),
  getAllOrders: () => api.get('/orders'),
  updateStatus: (id, status) => api.put(`/orders/${id}/status`, { status }),
  cancelOrder: (id) => api.put(`/orders/${id}/cancel`)
}

export const userService = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  changePassword: (data) => api.put('/users/change-password', data)
}

export const reviewService = {
  getProductReviews: (productId, params = {}) => api.get(`/reviews/product/${productId}`, { params }),
  getMyReviews: () => api.get('/reviews/my-reviews'),
  getEligible: () => api.get('/reviews/eligible'),
  createReview: (formData) => api.post('/reviews', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updateReview: (id, formData) => api.put(`/reviews/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteReview: (id) => api.delete(`/reviews/${id}`),
  markHelpful: (id) => api.post(`/reviews/${id}/helpful`)
}

export const addressService = {
  getAddresses: () => api.get('/addresses'),
  createAddress: (data) => api.post('/addresses', data),
  updateAddress: (id, data) => api.put(`/addresses/${id}`, data),
  deleteAddress: (id) => api.delete(`/addresses/${id}`)
}

export const paymentService = {
  createPaymentIntent: (data) => api.post('/payments/create-intent', data),
  getByOrder: (orderId) => api.get(`/payments/order/${orderId}`),
  updateStatus: (paymentId, data) => api.put(`/payments/${paymentId}`, data)
}

export const inventoryService = {
  getInventory: () => api.get('/inventory'),
  updateStock: (productId, data) => api.put(`/inventory/${productId}`, data)
}

export const wishlistService = {
  getWishlist: () => api.get('/wishlist'),
  getWishlistIds: () => api.get('/wishlist/ids'),
  addItem: (productId) => api.post('/wishlist', { product_id: productId }),
  removeItem: (productId) => api.delete(`/wishlist/${productId}`),
  toggle: (productId) => api.post('/wishlist/toggle', { product_id: productId }),
  moveToCart: (productId) => api.post(`/wishlist/${productId}/move-to-cart`),
  clear: () => api.delete('/wishlist/clear')
}

export default api
