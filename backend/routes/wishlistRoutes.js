import express from 'express'
import { protect } from '../middleware/authMiddleware.js'
import {
  getWishlist,
  getWishlistIds,
  addToWishlist,
  removeFromWishlist,
  toggleWishlist,
  moveToCart,
  clearWishlist
} from '../controllers/wishlistController.js'

const router = express.Router()

// All wishlist routes require authentication
router.use(protect)

router.get('/', getWishlist)
router.get('/ids', getWishlistIds)
router.post('/', addToWishlist)
router.post('/toggle', toggleWishlist)
router.delete('/clear', clearWishlist)
router.post('/:productId/move-to-cart', moveToCart)
router.delete('/:productId', removeFromWishlist)

export default router
