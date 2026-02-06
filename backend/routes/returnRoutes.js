import express from 'express'
import {
  createReturn,
  getReturnById,
  getOrderReturns,
  updateReturnStatus
} from '../controllers/returnController.js'

const router = express.Router()

router.post('/', createReturn)
router.get('/:returnId', getReturnById)
router.get('/order/:orderId', getOrderReturns)
router.put('/:returnId', updateReturnStatus)

export default router
