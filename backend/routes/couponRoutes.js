import express from 'express'
import {
  getAllCoupons,
  validateCoupon,
  createCoupon,
  updateCoupon,
  deleteCoupon
} from '../controllers/couponController.js'
import { authMiddleware, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

// Public route - validate coupon
router.post('/validate', authMiddleware, validateCoupon)

// Admin routes
router.get('/', authMiddleware, adminOnly, getAllCoupons)
router.post('/', authMiddleware, adminOnly, createCoupon)
router.put('/:id', authMiddleware, adminOnly, updateCoupon)
router.delete('/:id', authMiddleware, adminOnly, deleteCoupon)

export default router
