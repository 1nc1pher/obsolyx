import express from 'express'
import { registerUser, loginUser, getUserProfile, updateUserProfile, changePassword, forgotPassword, resetPassword } from '../controllers/userController.js'
import { protect } from '../middleware/authMiddleware.js'
import { validateRegister, validateLogin, validateChangePassword, validateForgotPassword, validateResetPassword, handleValidation } from '../middleware/validate.js'

const router = express.Router()

// Public routes
router.post('/register', validateRegister, handleValidation, registerUser)
router.post('/login', validateLogin, handleValidation, loginUser)
router.post('/forgot-password', validateForgotPassword, handleValidation, forgotPassword)
router.post('/reset-password', validateResetPassword, handleValidation, resetPassword)

// Protected routes
router.get('/profile', protect, getUserProfile)
router.put('/profile', protect, updateUserProfile)
router.put('/change-password', protect, validateChangePassword, handleValidation, changePassword)

export default router
