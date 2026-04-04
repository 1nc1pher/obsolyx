import { useContext } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'

/**
 * Redirects unauthenticated users to /login,
 * preserving the intended destination via ?redirect=
 */
export function ProtectedRoute({ children }) {
  const { isAuthenticated } = useContext(AuthContext)
  const location = useLocation()

  if (!isAuthenticated) {
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(location.pathname)}`}
        replace
      />
    )
  }

  return children
}

/**
 * Requires the logged-in user to have admin privileges.
 * Regular users are sent to /dashboard; guests to /login.
 */
export function AdminRoute({ children }) {
  const { isAuthenticated, user } = useContext(AuthContext)
  const location = useLocation()

  if (!isAuthenticated) {
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(location.pathname)}`}
        replace
      />
    )
  }

  if (!user?.is_admin) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}

/**
 * Requires the logged-in user to be a delivery person.
 */
export function DeliveryRoute({ children }) {
  const { isAuthenticated, user } = useContext(AuthContext)
  const location = useLocation()

  if (!isAuthenticated) {
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(location.pathname)}`}
        replace
      />
    )
  }

  if (!user?.is_delivery_man) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}

/**
 * Requires the logged-in user to be a buyer (non-admin, non-delivery).
 */
export function BuyerRoute({ children }) {
  const { isAuthenticated, user } = useContext(AuthContext)
  const location = useLocation()

  if (!isAuthenticated) {
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(location.pathname)}`}
        replace
      />
    )
  }

  if (user?.is_admin || user?.is_delivery_man) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}
