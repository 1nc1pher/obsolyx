import jwt from 'jsonwebtoken'

export const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '')
  
  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' })
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'obsolyx_secret_key_2024')
    req.user = decoded
    next()
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid' })
  }
}

// Alias for protect
export const protect = authMiddleware

// Admin authorization middleware
export const adminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authenticated' })
  }
  
  // Check if user has admin role (role_id === 2)
  if (req.user.role_id !== 2) {
    return res.status(403).json({ message: 'Access denied. Admin privileges required.' })
  }
  
  next()
}
