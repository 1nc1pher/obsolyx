import express from 'express'
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart
} from '../controllers/cartController.js'

const router = express.Router()

router.get('/:userId', getCart)
router.post('/:userId/items', addToCart)
router.put('/items/:cartItemId', updateCartItem)
router.delete('/items/:cartItemId', removeFromCart)
router.delete('/:userId/clear', clearCart)

export default router
