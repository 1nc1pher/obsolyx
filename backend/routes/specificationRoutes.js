import express from 'express'
import {
  getAllSpecifications,
  getProductSpecifications,
  addProductSpecification,
  createSpecification
} from '../controllers/specificationController.js'

const router = express.Router()

router.get('/', getAllSpecifications)
router.get('/product/:productId', getProductSpecifications)
router.post('/product/:productId', addProductSpecification)
router.post('/', createSpecification)

export default router
