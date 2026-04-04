import express from 'express'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const router = express.Router()

// Ensure upload directories exist
const uploadsDir = path.join(__dirname, '../uploads')
const productsDir = path.join(uploadsDir, 'products')
const categoriesDir = path.join(uploadsDir, 'categories')

;[uploadsDir, productsDir, categoriesDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
})

// Configure storage for product images
const productStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, productsDir)
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, 'product-' + uniqueSuffix + path.extname(file.originalname))
  }
})

// Configure storage for category images
const categoryStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, categoriesDir)
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, 'category-' + uniqueSuffix + path.extname(file.originalname))
  }
})

// File filter to accept only images
const imageFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase())
  const mimetype = allowedTypes.test(file.mimetype)
  
  if (mimetype && extname) {
    return cb(null, true)
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'))
  }
}

// Multer upload instances
const uploadProduct = multer({
  storage: productStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: imageFilter
})

const uploadCategory = multer({
  storage: categoryStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: imageFilter
})

// Upload product image (single)
router.post('/product', uploadProduct.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image file provided' })
    }
    
    const imageUrl = `/uploads/products/${req.file.filename}`
    res.json({ 
      message: 'Image uploaded successfully',
      imageUrl 
    })
  } catch (error) {
    res.status(500).json({ message: 'Error uploading image', error: error.message })
  }
})

// Upload multiple product images (up to 10)
router.post('/product/multiple', uploadProduct.array('images', 10), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No image files provided' })
    }
    
    const imageUrls = req.files.map(file => `/uploads/products/${file.filename}`)
    res.json({ 
      message: `${req.files.length} image(s) uploaded successfully`,
      imageUrls 
    })
  } catch (error) {
    res.status(500).json({ message: 'Error uploading images', error: error.message })
  }
})

// Upload category image
router.post('/category', uploadCategory.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image file provided' })
    }
    
    const imageUrl = `/uploads/categories/${req.file.filename}`
    res.json({ 
      message: 'Image uploaded successfully',
      imageUrl 
    })
  } catch (error) {
    res.status(500).json({ message: 'Error uploading image', error: error.message })
  }
})

// Delete image
router.delete('/:type/:filename', (req, res) => {
  try {
    const { type, filename } = req.params
    
    if (!['products', 'categories'].includes(type)) {
      return res.status(400).json({ message: 'Invalid image type' })
    }
    
    const filePath = path.join(uploadsDir, type, filename)
    
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
      res.json({ message: 'Image deleted successfully' })
    } else {
      res.status(404).json({ message: 'Image not found' })
    }
  } catch (error) {
    res.status(500).json({ message: 'Error deleting image', error: error.message })
  }
})

export default router
