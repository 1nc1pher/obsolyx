import express from 'express'
import {
  getProductInventory,
  getAllInventory,
  updateInventory,
  getLowStockItems
} from '../controllers/inventoryController.js'

const router = express.Router()

router.get('/', getAllInventory)
router.get('/low-stock', getLowStockItems)
router.get('/product/:productId', getProductInventory)
router.put('/product/:productId', updateInventory)

export default router
