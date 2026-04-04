import { useState, useContext, useEffect, useCallback } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import './Auth.css'

// Google OAuth Client ID - Replace with your actual client ID from Google Cloud Console
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
// Facebook App ID - Replace with your actual app ID from Facebook Developer Portal
const FACEBOOK_APP_ID = import.meta.env.VITE_FACEBOOK_APP_ID || ''

function Login() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { login, loginWithGoogle, loginWithFacebook, user } = useContext(AuthContext)
  
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [loginType, setLoginType] = useState('buyer') // buyer | admin | delivery_man
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [socialLoading, setSocialLoading] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const getDefaultRoute = (userData) => {
    if (userData?.is_delivery_man) return '/delivery-dashboard'
    if (userData?.is_admin) return '/admin'
    return '/dashboard'
  }

  const redirect = searchParams.get('redirect') || (loginType === 'admin' ? '/admin' : (loginType === 'delivery_man' ? '/delivery-dashboard' : '/dashboard'))

  // Handle successful login redirect
  const handleSuccessfulLogin = useCallback((userData) => {
    if (loginType === 'admin' && !userData.is_admin) {
      setError('You do not have admin privileges. Please choose the correct login type.')
      return false
    }
    if (loginType === 'delivery_man' && !userData.is_delivery_man) {
      setError('You are not registered as a delivery person. Please choose the correct login type.')
      return false
    }

    navigate(redirect || getDefaultRoute(userData))
    return true
  }, [loginType, navigate, redirect])

  useEffect(() => {
    if (user) {
      navigate(getDefaultRoute(user))
    }
  }, [user, navigate])

  // Google OAuth callback - defined early so it can be used in useEffect
  const handleGoogleCallback = useCallback(async (response) => {
    if (response.credential) {
      setSocialLoading('google')
      setError('')
      try {
        const userData = await loginWithGoogle(response.credential)
        handleSuccessfulLogin(userData)
      } catch (err) {
        setError(err.response?.data?.message || 'Google login failed')
      } finally {
        setSocialLoading('')
      }
    }
  }, [loginWithGoogle, handleSuccessfulLogin])

  // Initialize Google Sign-In
  useEffect(() => {
    const initGoogle = () => {
      if (GOOGLE_CLIENT_ID && window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleCallback
        })
        
        // Render the Google Sign-In button
        const buttonDiv = document.getElementById('google-signin-button')
        if (buttonDiv) {
          window.google.accounts.id.renderButton(buttonDiv, {
            theme: 'outline',
            size: 'large',
            width: '100%',
            text: 'continue_with'
          })
        }
      }
    }

    // Try immediately
    initGoogle()

    // Also try after a delay in case SDK loads late
    const timer = setTimeout(initGoogle, 1000)
    return () => clearTimeout(timer)
  }, [handleGoogleCallback])

  // Initialize Facebook SDK
  useEffect(() => {
    if (FACEBOOK_APP_ID) {
      // Load Facebook SDK
      window.fbAsyncInit = function() {
        window.FB.init({
          appId: FACEBOOK_APP_ID,
          cookie: true,
          xfbml: true,
          version: 'v18.0'
        })
      }

      // Load SDK script if not already loaded
      if (!document.getElementById('facebook-jssdk')) {
        const script = document.createElement('script')
        script.id = 'facebook-jssdk'
        script.src = 'https://connect.facebook.net/en_US/sdk.js'
        script.async = true
        script.defer = true
        document.body.appendChild(script)
      }
    }
  }, [])

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const userData = await login(formData.email, formData.password, loginType)
      handleSuccessfulLogin(userData)
    } catch (err) {
      if (err.code === 'ERR_NETWORK') {
        setError('Cannot connect to server. Please make sure the backend is running on port 5000.')
      } else {
        setError(err.response?.data?.message || 'Login failed. Please check your credentials.')
      }
    } finally {
      setLoading(false)
    }
  }

  // Handle Google Sign-In button click
  const handleGoogleLogin = () => {
    if (loginType !== 'buyer') {
      setError('Social login is available only for Buyer login. Use email/password for Admin or Delivery login.')
      return
    }

    if (!GOOGLE_CLIENT_ID) {
      setError('Google OAuth is not configured. Please add VITE_GOOGLE_CLIENT_ID to your .env file.')
      return
    }

    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          // Fallback: render a button
          setError('Please allow popups or try the email/password login.')
        }
      })
    } else {
      setError('Google Sign-In is not available. Please refresh the page.')
    }
  }

  // Handle Facebook Login
  const handleFacebookLogin = () => {
    if (loginType !== 'buyer') {
      setError('Social login is available only for Buyer login. Use email/password for Admin or Delivery login.')
      return
    }

    if (!FACEBOOK_APP_ID) {
      setError('Facebook OAuth is not configured. Please add VITE_FACEBOOK_APP_ID to your .env file.')
      return
    }

    if (window.FB) {
      window.FB.login(async (response) => {
        if (response.authResponse) {
          setSocialLoading('facebook')
          setError('')
          try {
            const { accessToken, userID } = response.authResponse
            const userData = await loginWithFacebook(accessToken, userID)
            handleSuccessfulLogin(userData)
          } catch (err) {
            setError(err.response?.data?.message || 'Facebook login failed')
          } finally {
            setSocialLoading('')
          }
        }
      }, { scope: 'email,public_profile' })
    } else {
      setError('Facebook SDK not loaded. Please refresh the page and try again.')
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <Link to="/" className="auth-logo">
              <span className="logo-icon">🖥️</span>
              <span className="logo-text">Obsolyx</span>
            </Link>
            <h1>Welcome Back</h1>
            <p>Sign in to your account to continue</p>
          </div>

          {/* Login Type Toggle */}
          <div className="login-type-toggle">
            <button 
              type="button"
              className={`toggle-btn ${loginType === 'buyer' ? 'active' : ''}`}
              onClick={() => setLoginType('buyer')}
            >
              <span className="toggle-icon">👤</span>
              Buyer Login
            </button>
            <button 
              type="button"
              className={`toggle-btn ${loginType === 'admin' ? 'active' : ''}`}
              onClick={() => setLoginType('admin')}
            >
              <span className="toggle-icon">🔐</span>
              Admin Login
            </button>
            <button 
              type="button"
              className={`toggle-btn ${loginType === 'delivery_man' ? 'active' : ''}`}
              onClick={() => setLoginType('delivery_man')}
            >
              <span className="toggle-icon">🚚</span>
              Delivery Login
            </button>
          </div>

          {loginType === 'admin' && (
            <div className="admin-notice">
              <span className="notice-icon">ℹ️</span>
              Admin access is for authorized personnel only
            </div>
          )}
          {loginType === 'delivery_man' && (
            <div className="admin-notice">
              <span className="notice-icon">ℹ️</span>
              Delivery login is for registered delivery staff only
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            {error && <div className="error-message">{error}</div>}

            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="password-input-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20C7 20 2.73 16.89 1 12c.92-2.6 2.74-4.78 5.06-6.2" />
                      <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c5 0 9.27 3.11 11 8a11.78 11.78 0 0 1-1.67 2.92" />
                      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="form-options">
              <label className="checkbox-label">
                <input type="checkbox" />
                <span>Remember me</span>
              </label>
              <Link to="/forgot-password" className="forgot-link">Forgot Password?</Link>
            </div>

            <button type="submit" className="btn btn-primary btn-auth" disabled={loading || socialLoading}>
              {loading ? 'Signing in...' : `Sign In as ${loginType === 'admin' ? 'Admin' : (loginType === 'delivery_man' ? 'Delivery' : 'Buyer')}`}
            </button>
          </form>

          {loginType === 'buyer' && (
            <>
              {/* Social Login Divider */}
              <div className="auth-divider">
                <span>or continue with</span>
              </div>

              {/* Google Sign-In Button Container */}
              <div className="social-login" style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
                <div id="google-signin-button" style={{ width: '100%', display: 'flex', justifyContent: 'center' }}></div>
              </div>
              
              {/* Fallback manual Google button if SDK doesn't render */}
              {!window.google?.accounts?.id && (
                <div className="social-login" style={{ gridTemplateColumns: '1fr' }}>
                  <button 
                    type="button" 
                    className="btn-social btn-google"
                    onClick={handleGoogleLogin}
                    disabled={loading || socialLoading}
                  >
                    <span className="icon">
                      {socialLoading === 'google' ? (
                        <span className="spinner-small"></span>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                        </svg>
                      )}
                    </span>
                    {socialLoading === 'google' ? 'Signing in...' : 'Continue with Google'}
                  </button>
                </div>
              )}
            </>
          )}

          <div className="auth-footer">
            <p>Don't have an account? <Link to="/register">Sign up</Link></p>
          </div>
        </div>

        <div className="auth-features">
          <h2>Why Choose Obsolyx?</h2>
          <ul>
            <li>
              <span className="icon">🚀</span>
              <div>
                <strong>Fast Shipping</strong>
                <p>Free delivery on orders over $100</p>
              </div>
            </li>
            <li>
              <span className="icon">🛡️</span>
              <div>
                <strong>Secure Shopping</strong>
                <p>100% secure payment guaranteed</p>
              </div>
            </li>
            <li>
              <span className="icon">💯</span>
              <div>
                <strong>Quality Products</strong>
                <p>Only genuine PC components</p>
              </div>
            </li>
            <li>
              <span className="icon">🔄</span>
              <div>
                <strong>Easy Returns</strong>
                <p>30-day hassle-free returns</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default Login