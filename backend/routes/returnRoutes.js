import express from 'express'
import {
  createReturn,
  getReturnById,
  getOrderReturns,
  getRequestedReturnsForAdmin,
  resolveReturnByAdmin,
  updateReturnStatus,
  getReturnsPendingAssignment,
  assignReturnToDeliveryMan,
  getMyAssignedReturns,
  pickAssignedReturn,
  completeAssignedReturn,
  markReplacementDeliveredToCustomer,
  confirmReplacementByBuyer
} from '../controllers/returnController.js'
import { authMiddleware, adminOnly, deliveryOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/', authMiddleware, createReturn)
router.get('/order/:orderId', authMiddleware, getOrderReturns)
router.get('/admin/requested', authMiddleware, adminOnly, getRequestedReturnsForAdmin)
router.get('/admin/pending-assignment-returns', authMiddleware, adminOnly, getReturnsPendingAssignment)
router.put('/admin/:returnId/assign-delivery', authMiddleware, adminOnly, assignReturnToDeliveryMan)
router.put('/:returnId/admin-action', authMiddleware, adminOnly, resolveReturnByAdmin)
router.get('/delivery/my-assignments', authMiddleware, deliveryOnly, getMyAssignedReturns)
router.put('/delivery/:returnId/pick', authMiddleware, deliveryOnly, pickAssignedReturn)
router.put('/delivery/:returnId/mark-delivered', authMiddleware, deliveryOnly, completeAssignedReturn)
router.put('/delivery/:returnId/mark-replacement-delivered', authMiddleware, deliveryOnly, markReplacementDeliveredToCustomer)
router.put('/:returnId/confirm-replacement', authMiddleware, confirmReplacementByBuyer)
router.get('/:returnId', authMiddleware, getReturnById)
router.put('/:returnId', authMiddleware, adminOnly, updateReturnStatus)

export default router
