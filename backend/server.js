import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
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
import couponRoutes from './routes/couponRoutes.js'
import { errorHandler } from './middleware/errorHandler.js'

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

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
app.use('/api/coupons', couponRoutes)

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
