import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import rateLimit from 'express-rate-limit'
import { handleWebhook } from './controllers/paymentController.js'
import productRoutes from './routes/productRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import userRoutes from './routes/userRoutes.js'
import categoryRoutes from './routes/categoryRoutes.js'
import cartRoutes from './routes/cartRoutes.js'
import reviewRoutes from './routes/reviewRoutes.js'
import addressRoutes from './routes/addressRoutes.js'
import inventoryRoutes from './routes/inventoryRoutes.js'
import paymentRoutes from './routes/paymentRoutes.js'
import shipmentRoutes from './routes/shipmentRoutes.js'
import returnRoutes from './routes/returnRoutes.js'
import specificationRoutes from './routes/specificationRoutes.js'
import oauthRoutes from './routes/oauthRoutes.js'
import uploadRoutes from './routes/uploadRoutes.js'
import wishlistRoutes from './routes/wishlistRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import { errorHandler } from './middleware/errorHandler.js'

dotenv.config()

// Validate required environment variables at startup
if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET environment variable is not set. Server cannot start.')
  process.exit(1)
}

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = process.env.PORT || 5000
const isProduction = process.env.NODE_ENV === 'production'

// Stripe webhook needs raw body — must be registered BEFORE express.json()
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), handleWebhook)

// Middleware
app.use(cors({
  // origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  origin: ['http://localhost:5173', 'http://localhost:3000', process.env.FRONTEND_URL].filter(Boolean),
  credentials: true
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Rate limiting
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isProduction ? 300 : 2000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests, please try again later.' }
})

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProduction ? 50 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts, please try again later.' }
})

app.use('/api/users/login', authLimiter)
app.use('/api/users/register', authLimiter)
app.use('/api/users/forgot-password', authLimiter)
app.use('/api/', generalLimiter)

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// Routes
app.use('/api/products', productRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/users', userRoutes)
app.use('/api/categories', categoryRoutes)
app.use('/api/cart', cartRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/addresses', addressRoutes)
app.use('/api/inventory', inventoryRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/shipments', shipmentRoutes)
app.use('/api/returns', returnRoutes)
app.use('/api/specifications', specificationRoutes)
app.use('/api/auth', oauthRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/wishlist', wishlistRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/notifications', notificationRoutes)

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Obsolyx API is running' })
})

// Root route
app.get('/', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Welcome to Obsolyx API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      products: '/api/products',
      categories: '/api/categories',
      users: '/api/users',
      orders: '/api/orders',
      cart: '/api/cart'
    }
  })
})

// Error handling middleware
app.use(errorHandler)

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
})

export default app
