import express from 'express'
import {
  createPayment,
  createPaymentIntent,
  handleWebhook,
  getPaymentByOrder,
  updatePaymentStatus
} from '../controllers/paymentController.js'
import { authMiddleware, adminOnly } from '../middleware/authMiddleware.js'
import { validatePaymentIntent, handleValidation } from '../middleware/validate.js'

const router = express.Router()

// Stripe webhook (raw body) — also registered in server.js before express.json()
router.post('/webhook', handleWebhook)

// Auth-protected
router.post('/create-intent', authMiddleware, validatePaymentIntent, handleValidation, createPaymentIntent)
router.post('/', authMiddleware, createPayment)
router.get('/order/:orderId', authMiddleware, getPaymentByOrder)

// Admin
router.put('/:paymentId', authMiddleware, adminOnly, updatePaymentStatus)

export default router
