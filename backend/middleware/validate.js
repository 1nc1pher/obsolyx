/**
 * Centralised validation rules using express-validator.
 *
 * Usage in routes:
 *   import { validateRegister, handleValidation } from '../middleware/validate.js'
 *   router.post('/register', validateRegister, handleValidation, registerUser)
 */
import { body, param, validationResult } from 'express-validator'

// ── Generic handler — place LAST in the validation chain ────────────────────
export const handleValidation = (req, res, next) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg }))
    })
  }
  next()
}

// ── Auth ─────────────────────────────────────────────────────────────────────
export const validateRegister = [
  body('first_name').trim().notEmpty().withMessage('First name is required')
    .isLength({ max: 50 }).withMessage('First name must be 50 chars or fewer'),
  body('last_name').trim().notEmpty().withMessage('Last name is required')
    .isLength({ max: 50 }).withMessage('Last name must be 50 chars or fewer'),
  body('email').trim().normalizeEmail().isEmail().withMessage('A valid email is required'),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain at least one letter')
    .matches(/\d/).withMessage('Password must contain at least one number'),
  body('phone').optional({ nullable: true })
    .matches(/^\+?[\d\s\-().]{7,20}$/).withMessage('Invalid phone number format'),
  body('role').optional()
    .isIn(['buyer', 'user']).withMessage('Self registration only supports buyer accounts')
]

export const validateLogin = [
  body('email').trim().normalizeEmail().isEmail().withMessage('A valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  body('role').optional()
    .isIn(['buyer', 'admin', 'delivery_man']).withMessage('Role must be buyer, admin, or delivery_man')
]

export const validateChangePassword = [
  body('current_password').notEmpty().withMessage('Current password is required'),
  body('new_password')
    .isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
    .matches(/[A-Za-z]/).withMessage('New password must contain at least one letter')
    .matches(/\d/).withMessage('New password must contain at least one number')
]

export const validateForgotPassword = [
  body('email').trim().normalizeEmail().isEmail().withMessage('A valid email is required')
]

export const validateResetPassword = [
  body('token').trim().notEmpty().withMessage('Reset token is required'),
  body('new_password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain at least one letter')
    .matches(/\d/).withMessage('Password must contain at least one number')
]

// ── Products ─────────────────────────────────────────────────────────────────
export const validateCreateProduct = [
  body('name').trim().notEmpty().withMessage('Product name is required')
    .isLength({ max: 200 }).withMessage('Name must be 200 chars or fewer'),
  body('base_price').isFloat({ gt: 0 }).withMessage('Price must be a positive number'),
  body('purchase_cost').optional().isFloat({ min: 0 }).withMessage('Purchase cost must be non-negative'),
  body('stock_quantity').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('category_id').isInt({ gt: 0 }).withMessage('A valid category is required'),
  body('discount_percentage').optional()
    .isFloat({ min: 0, max: 100 }).withMessage('Discount must be 0-100')
]

export const validateUpdateProduct = [
  param('id').isInt({ gt: 0 }).withMessage('Invalid product ID'),
  body('base_price').optional().isFloat({ gt: 0 }).withMessage('Price must be positive'),
  body('purchase_cost').optional().isFloat({ min: 0 }).withMessage('Purchase cost must be non-negative'),
  body('stock_quantity').optional().isInt({ min: 0 }).withMessage('Stock must be non-negative'),
  body('discount_percentage').optional()
    .isFloat({ min: 0, max: 100 }).withMessage('Discount must be 0-100')
]

// ── Orders ───────────────────────────────────────────────────────────────────
export const validateCreateOrder = [
  body('shipping_address_id').isInt({ gt: 0 }).withMessage('A valid shipping address is required'),
  body('payment_method').notEmpty().withMessage('Payment method is required')
    .isIn(['cash_on_delivery', 'credit_card', 'stripe']).withMessage('Invalid payment method')
]

// ── Addresses ────────────────────────────────────────────────────────────────
export const validateCreateAddress = [
  body('full_name').trim().notEmpty().withMessage('Full name is required'),
  body('street_address').trim().notEmpty().withMessage('Street address is required'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('postal_code').trim().notEmpty().withMessage('Postal / ZIP code is required'),
  body('country').trim().notEmpty().withMessage('Country is required')
]

// ── Payments (Stripe intent) ─────────────────────────────────────────────────
export const validatePaymentIntent = [
  body('amount').isInt({ gt: 0 }).withMessage('Amount must be a positive integer (cents)'),
  body('currency').optional().isLength({ min: 3, max: 3 }).withMessage('Currency must be 3-letter ISO code')
]
