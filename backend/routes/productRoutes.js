import express from 'express'
import {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getFeaturedProducts,
  getProductsByCategory,
  searchProducts
} from '../controllers/productController.js'

const router = express.Router()

router.get('/', getAllProducts)
router.get('/featured', getFeaturedProducts)
router.get('/search', searchProducts)
router.get('/category/:categoryId', getProductsByCategory)
router.get('/:id', getProductById)
router.post('/', createProduct)
router.put('/:id', updateProduct)
router.delete('/:id', deleteProduct)

export default router
