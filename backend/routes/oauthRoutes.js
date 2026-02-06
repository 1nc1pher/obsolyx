import express from 'express'
import { googleAuth, facebookAuth } from '../controllers/oauthController.js'

const router = express.Router()

// Google OAuth
router.post('/google', googleAuth)

// Facebook OAuth
router.post('/facebook', facebookAuth)

export default router
