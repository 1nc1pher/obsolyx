import express from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { protect } from '../middleware/authMiddleware.js'
import {
  getProductReviews,
  getMyReviews,
  getEligibleProducts,
  createReview,
  updateReview,
  deleteReview,
  markHelpful
} from '../controllers/reviewController.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const router = express.Router()

// ── Review image upload setup ───────────────────────────────────────────────
const reviewsDir = path.join(__dirname, '../uploads/reviews')
if (!fs.existsSync(reviewsDir)) {
  fs.mkdirSync(reviewsDir, { recursive: true })
}

const reviewStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, reviewsDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, 'review-' + uniqueSuffix + path.extname(file.originalname))
  }
})

const imageFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp/
  const ext = allowed.test(path.extname(file.originalname).toLowerCase())
  const mime = allowed.test(file.mimetype)
  if (ext && mime) return cb(null, true)
  cb(new Error('Only image files (jpeg, jpg, png, gif, webp) are allowed'))
}

const uploadReviewImages = multer({
  storage: reviewStorage,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 }, // 5 MB per file, max 5 files
  fileFilter: imageFilter
})

// ── Public routes ───────────────────────────────────────────────────────────
router.get('/product/:productId', getProductReviews)

// ── Authenticated routes ────────────────────────────────────────────────────
router.get('/my-reviews', protect, getMyReviews)
router.get('/eligible', protect, getEligibleProducts)
router.post('/', protect, uploadReviewImages.array('images', 5), createReview)
router.put('/:reviewId', protect, uploadReviewImages.array('images', 5), updateReview)
router.delete('/:reviewId', protect, deleteReview)
router.post('/:reviewId/helpful', protect, markHelpful)

export default router
