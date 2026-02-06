import express from 'express'
import {
  getProductReviews,
  createReview,
  updateReview,
  deleteReview
} from '../controllers/reviewController.js'

const router = express.Router()

router.get('/product/:productId', getProductReviews)
router.post('/', createReview)
router.put('/:reviewId', updateReview)
router.delete('/:reviewId', deleteReview)

export default router
