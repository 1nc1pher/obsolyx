import express from 'express'
import { protect, superAdminOnly, adminOnly } from '../middleware/authMiddleware.js'
import {
  sendInvite,
  validateInvite,
  acceptInvite,
  listInvites,
  listAdminUsers,
  revokeInvite,
  changeUserRole
} from '../controllers/adminInviteController.js'
import { getAdminAnalyticsSummary, getTopSoldProductsTrend, getCategoryMonthlySalesTrend, getMonthlyProfitTrend, getProfitProductsByDay } from '../controllers/adminAnalyticsController.js'

const router = express.Router()

// ── Public routes (for invite acceptance flow) ──────────────────────────
router.get('/invite/validate', validateInvite)
router.post('/invite/accept', acceptInvite)

// ── Admin analytics (admin + super admin) ───────────────────────────────
router.get('/analytics/summary', protect, adminOnly, getAdminAnalyticsSummary)
router.get('/analytics/monthly-profit-trend', protect, adminOnly, getMonthlyProfitTrend)
router.get('/analytics/profit-products-by-day', protect, adminOnly, getProfitProductsByDay)
router.get('/analytics/top-sold-products-trend', protect, adminOnly, getTopSoldProductsTrend)
router.get('/analytics/category-monthly-trend/:categoryId', protect, adminOnly, getCategoryMonthlySalesTrend)

// ── Super Admin only routes ─────────────────────────────────────────────
router.post('/invite', protect, superAdminOnly, sendInvite)
router.get('/invites', protect, superAdminOnly, listInvites)
router.delete('/invite/:id', protect, superAdminOnly, revokeInvite)
router.get('/team', protect, superAdminOnly, listAdminUsers)
router.put('/team/:userId/role', protect, superAdminOnly, changeUserRole)

export default router
