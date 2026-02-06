import express from 'express'
import {
  createPayment,
  getPaymentByOrder,
  updatePaymentStatus
} from '../controllers/paymentController.js'

const router = express.Router()

router.post('/', createPayment)
router.get('/order/:orderId', getPaymentByOrder)
router.put('/:paymentId', updatePaymentStatus)

export default router
