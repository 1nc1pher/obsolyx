import express from 'express'
import {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getFeaturedProducts,
  getProductsByCategory,
  searchProducts,
  getProductFilters,
  getSpecTemplates
} from '../controllers/productController.js'
import { validateCreateProduct, validateUpdateProduct, handleValidation } from '../middleware/validate.js'
import { protect, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

// Static routes MUST come before /:id to avoid matching "filters" as an id
router.get('/filters', getProductFilters)
router.get('/featured', getFeaturedProducts)
router.get('/search', searchProducts)
router.get('/spec-templates', getSpecTemplates)
router.get('/category/:categoryId', getProductsByCategory)
router.get('/', getAllProducts)
router.get('/:id', getProductById)

// Protected admin routes — require authentication + admin role
router.post('/', protect, adminOnly, validateCreateProduct, handleValidation, createProduct)
router.put('/:id', protect, adminOnly, validateUpdateProduct, handleValidation, updateProduct)
router.delete('/:id', protect, adminOnly, deleteProduct)

export default router
