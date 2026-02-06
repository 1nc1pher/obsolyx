import express from 'express'
import { registerUser, loginUser, getUserProfile, updateUserProfile, changePassword } from '../controllers/userController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = express.Router()

// Public routes
router.post('/register', registerUser)
router.post('/login', loginUser)

// Protected routes
router.get('/profile', protect, getUserProfile)
router.put('/profile', protect, updateUserProfile)
router.put('/change-password', protect, changePassword)

export default router
