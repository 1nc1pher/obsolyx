import jwt from 'jsonwebtoken'

export const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '')
  
  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' })
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.user = decoded
    next()
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid' })
  }
}

// Alias for protect
export const protect = authMiddleware

// Admin authorization middleware (role_id 2 = admin, 3 = super_admin)
export const adminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authenticated' })
  }
  
  const isAdmin = Boolean(req.user.is_admin) || req.user.role === 'admin'
  if (!isAdmin) {
    return res.status(403).json({ message: 'Access denied. Admin privileges required.' })
  }
  
  next()
}

// Super Admin only middleware (role_id 3)
export const superAdminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authenticated' })
  }
  
  const isSuperAdmin = Boolean(req.user.is_super_admin)
  if (!isSuperAdmin) {
    return res.status(403).json({ message: 'Access denied. Super Admin privileges required.' })
  }
  
  next()
}

// Delivery person authorization middleware (role_id 4)
export const deliveryOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authenticated' })
  }

  const isDelivery = Boolean(req.user.is_delivery_man) || req.user.role === 'delivery_man'
  if (!isDelivery) {
    return res.status(403).json({ message: 'Access denied. Delivery personnel only.' })
  }

  next()
}
