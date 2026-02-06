import { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'

export const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('obsolyx-user')
      return saved ? JSON.parse(saved) : null
    } catch (e) {
      localStorage.removeItem('obsolyx-user')
      return null
    }
  })
  const [token, setToken] = useState(() => {
    return localStorage.getItem('obsolyx-token') || null
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Set token in API headers when it changes
  useEffect(() => {
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
    } else {
      delete api.defaults.headers.common['Authorization']
    }
  }, [token])

  const handleAuthSuccess = (userData, authToken) => {
    setUser(userData)
    setToken(authToken)
    localStorage.setItem('obsolyx-user', JSON.stringify(userData))
    localStorage.setItem('obsolyx-token', authToken)
    setError(null)
  }

  const login = async (email, password) => {
    setLoading(true)
    setError(null)
    try {
      const response = await api.post('/users/login', { email, password })
      const { user: userData, token: authToken } = response.data
      handleAuthSuccess(userData, authToken)
      return userData
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Login failed'
      setError(message)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const register = async (userData) => {
    setLoading(true)
    setError(null)
    try {
      const response = await api.post('/users/register', userData)
      const { user: newUser, token: authToken } = response.data
      handleAuthSuccess(newUser, authToken)
      return newUser
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Registration failed'
      setError(message)
      throw error
    } finally {
      setLoading(false)
    }
  }

  // Google OAuth login
  const loginWithGoogle = async (credential) => {
    setLoading(true)
    setError(null)
    try {
      const response = await api.post('/auth/google', { credential })
      const { user: userData, token: authToken } = response.data
      handleAuthSuccess(userData, authToken)
      return userData
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Google login failed'
      setError(message)
      throw error
    } finally {
      setLoading(false)
    }
  }

  // Facebook OAuth login
  const loginWithFacebook = async (accessToken, userID) => {
    setLoading(true)
    setError(null)
    try {
      const response = await api.post('/auth/facebook', { accessToken, userID })
      const { user: userData, token: authToken } = response.data
      handleAuthSuccess(userData, authToken)
      return userData
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Facebook login failed'
      setError(message)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    setUser(null)
    setToken(null)
    setError(null)
    localStorage.removeItem('obsolyx-user')
    localStorage.removeItem('obsolyx-token')
    localStorage.removeItem('obsolyx-cart')
  }

  const updateUser = (userData) => {
    setUser(userData)
    localStorage.setItem('obsolyx-user', JSON.stringify(userData))
  }

  const clearError = () => setError(null)

  const isAuthenticated = !!user && !!token

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      loading,
      error,
      login, 
      register,
      loginWithGoogle,
      loginWithFacebook,
      logout, 
      updateUser,
      clearError,
      isAuthenticated 
    }}>
      {children}
    </AuthContext.Provider>
  )
}
