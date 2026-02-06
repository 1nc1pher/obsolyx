import express from 'express'
import {
  createOrderFromCart,
  getOrderById,
  getUserOrders,
  getAllOrders,
  updateOrderStatus,
  cancelOrder
} from '../controllers/orderController.js'
import { authMiddleware, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

// User routes (requires authentication)
router.post('/create', authMiddleware, createOrderFromCart)
router.get('/my-orders', authMiddleware, getUserOrders)
router.get('/:id', authMiddleware, getOrderById)
router.put('/:id/cancel', authMiddleware, cancelOrder)

// Admin routes
router.get('/', authMiddleware, adminOnly, getAllOrders)
router.put('/:id/status', authMiddleware, adminOnly, updateOrderStatus)

export default router
