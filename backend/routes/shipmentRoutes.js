import express from 'express'
import {
  createShipment,
  getShipmentByOrder,
  updateShipmentStatus,
  trackShipment
} from '../controllers/shipmentController.js'

const router = express.Router()

router.post('/', createShipment)
router.get('/order/:orderId', getShipmentByOrder)
router.get('/track/:trackingNumber', trackShipment)
router.put('/:shipmentId', updateShipmentStatus)

export default router
