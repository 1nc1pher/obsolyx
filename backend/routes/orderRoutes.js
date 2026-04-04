import express from 'express'
import {
  createOrderFromCart,
  getOrderById,
  getUserOrders,
  getAllOrders,
  updateOrderStatus,
  cancelOrder,
  getAvailableDeliveryOrders,
  pickOrderForDelivery,
  markOrderDeliveredByDeliveryMan,
  getDeliveryDashboard,
  confirmOrderDelivery,
  getDeliveryMenWorkload,
  getOrdersPendingAssignment,
  assignOrderToDeliveryMan
} from '../controllers/orderController.js'
import { authMiddleware, adminOnly, deliveryOnly } from '../middleware/authMiddleware.js'
import { validateCreateOrder, handleValidation } from '../middleware/validate.js'

const router = express.Router()

// User routes (requires authentication)
router.post('/create', authMiddleware, validateCreateOrder, handleValidation, createOrderFromCart)
router.get('/my-orders', authMiddleware, getUserOrders)

// Delivery routes
router.get('/delivery/available', authMiddleware, deliveryOnly, getAvailableDeliveryOrders)
router.put('/delivery/:id/pick', authMiddleware, deliveryOnly, pickOrderForDelivery)
router.put('/delivery/:id/mark-delivered', authMiddleware, deliveryOnly, markOrderDeliveredByDeliveryMan)
router.get('/delivery/my-dashboard', authMiddleware, deliveryOnly, getDeliveryDashboard)

router.get('/:id', authMiddleware, getOrderById)
router.put('/:id/cancel', authMiddleware, cancelOrder)
router.put('/:id/confirm-delivery', authMiddleware, confirmOrderDelivery)

// Admin routes
router.get('/', authMiddleware, adminOnly, getAllOrders)
router.get('/admin/delivery-men-workload', authMiddleware, adminOnly, getDeliveryMenWorkload)
router.get('/admin/pending-assignment-orders', authMiddleware, adminOnly, getOrdersPendingAssignment)
router.put('/admin/:id/assign-delivery', authMiddleware, adminOnly, assignOrderToDeliveryMan)
router.put('/:id/status', authMiddleware, adminOnly, updateOrderStatus)

export default router
