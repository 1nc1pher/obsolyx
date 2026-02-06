import { useState, useContext, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import './Auth.css'

// Google OAuth Client ID - Replace with your actual client ID from Google Cloud Console
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
// Facebook App ID - Replace with your actual app ID from Facebook Developer Portal
const FACEBOOK_APP_ID = import.meta.env.VITE_FACEBOOK_APP_ID || ''

function Register() {
  const navigate = useNavigate()
  const { user, register, loginWithGoogle, loginWithFacebook } = useContext(AuthContext)
  
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  })
  const [accountType, setAccountType] = useState('user') // 'user' or 'admin'
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [socialLoading, setSocialLoading] = useState('')
  const [passwordStrength, setPasswordStrength] = useState(0)

  // Handle successful registration redirect
  const handleSuccessfulAuth = useCallback((userData) => {
    if (userData.is_admin) {
      navigate('/admin')
    } else {
      navigate('/dashboard')
    }
  }, [navigate])

  useEffect(() => {
    if (user) {
      if (user.is_admin) {
        navigate('/admin')
      } else {
        navigate('/dashboard')
      }
    }
  }, [user, navigate])

  const checkPasswordStrength = (password) => {
    let strength = 0
    if (password.length >= 8) strength++
    if (/[a-z]/.test(password)) strength++
    if (/[A-Z]/.test(password)) strength++
    if (/[0-9]/.test(password)) strength++
    if (/[^a-zA-Z0-9]/.test(password)) strength++
    return strength
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData({
      ...formData,
      [name]: value
    })
    setError('')

    if (name === 'password') {
      setPasswordStrength(checkPasswordStrength(value))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters')
      setLoading(false)
      return
    }

    try {
      const userData = await register({
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        role_id: accountType === 'admin' ? 2 : 1
      })
      
      if (userData.is_admin) {
        navigate('/admin')
      } else {
        navigate('/dashboard')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const getPasswordStrengthLabel = () => {
    if (passwordStrength <= 1) return { label: 'Weak', color: '#ef4444' }
    if (passwordStrength <= 3) return { label: 'Medium', color: '#f59e0b' }
    return { label: 'Strong', color: '#22c55e' }
  }

  // Google OAuth callback - defined early so it can be used in useEffect
  const handleGoogleCallback = useCallback(async (response) => {
    if (response.credential) {
      setSocialLoading('google')
      setError('')
      try {
        const userData = await loginWithGoogle(response.credential)
        handleSuccessfulAuth(userData)
      } catch (err) {
        setError(err.response?.data?.message || 'Google signup failed')
      } finally {
        setSocialLoading('')
      }
    }
  }, [loginWithGoogle, handleSuccessfulAuth])

  // Initialize Google Sign-In
  useEffect(() => {
    const initGoogle = () => {
      if (GOOGLE_CLIENT_ID && window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleCallback
        })
        
        // Render the Google Sign-In button
        const buttonDiv = document.getElementById('google-signup-button')
        if (buttonDiv) {
          window.google.accounts.id.renderButton(buttonDiv, {
            theme: 'outline',
            size: 'large',
            width: '100%',
            text: 'signup_with'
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

  // Handle Google Sign-In button click (fallback)
  const handleGoogleLogin = () => {
    if (!GOOGLE_CLIENT_ID) {
      setError('Google OAuth is not configured. Please add VITE_GOOGLE_CLIENT_ID to your .env file.')
      return
    }

    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt()
    } else {
      setError('Google Sign-In is not available. Please refresh the page.')
    }
  }

  // Handle Facebook Login
  const handleFacebookLogin = () => {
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
            handleSuccessfulAuth(userData)
          } catch (err) {
            setError(err.response?.data?.message || 'Facebook signup failed')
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
        <div className="auth-card register-card">
          <div className="auth-header">
            <Link to="/" className="auth-logo">
              <span className="logo-icon">🖥️</span>
              <span className="logo-text">Obsolyx</span>
            </Link>
            <h1>Create Account</h1>
            <p>Join us to start shopping for the best PC parts</p>
          </div>

          {/* Account Type Toggle */}
          <div className="login-type-toggle">
            <button 
              type="button"
              className={`toggle-btn ${accountType === 'user' ? 'active' : ''}`}
              onClick={() => setAccountType('user')}
            >
              <span className="toggle-icon">👤</span>
              User Account
            </button>
            <button 
              type="button"
              className={`toggle-btn ${accountType === 'admin' ? 'active' : ''}`}
              onClick={() => setAccountType('admin')}
            >
              <span className="toggle-icon">🔐</span>
              Admin Account
            </button>
          </div>

          {accountType === 'admin' && (
            <div className="admin-notice">
              <span className="notice-icon">ℹ️</span>
              Admin accounts have full access to manage products, orders, and users
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            {error && <div className="error-message">{error}</div>}

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="first_name">First Name</label>
                <input
                  type="text"
                  id="first_name"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  placeholder="First name"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="last_name">Last Name</label>
                <input
                  type="text"
                  id="last_name"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  placeholder="Last name"
                  required
                />
              </div>
            </div>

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
              <label htmlFor="phone">Phone Number (Optional)</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Enter your phone number"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create a strong password"
                required
              />
              {formData.password && (
                <div className="password-strength">
                  <div className="strength-bars">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div 
                        key={i} 
                        className={`bar ${i <= passwordStrength ? 'active' : ''}`}
                        style={{ backgroundColor: i <= passwordStrength ? getPasswordStrengthLabel().color : '' }}
                      />
                    ))}
                  </div>
                  <span style={{ color: getPasswordStrengthLabel().color }}>
                    {getPasswordStrengthLabel().label}
                  </span>
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password</label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm your password"
                required
              />
              {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                <span className="field-error">Passwords do not match</span>
              )}
            </div>

            <div className="form-options">
              <label className="checkbox-label">
                <input type="checkbox" required />
                <span>I agree to the <Link to="/terms">Terms of Service</Link> and <Link to="/privacy">Privacy Policy</Link></span>
              </label>
            </div>

            <button type="submit" className="btn btn-primary btn-auth" disabled={loading || socialLoading}>
              {loading ? 'Creating Account...' : `Create ${accountType === 'admin' ? 'Admin' : 'User'} Account`}
            </button>
          </form>

          {/* Social Login Divider */}
          <div className="auth-divider">
            <span>or sign up with</span>
          </div>

          {/* Google Sign-In Button Container */}
          <div className="social-login" style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
            <div id="google-signup-button" style={{ width: '100%', display: 'flex', justifyContent: 'center' }}></div>
          </div>

          <div className="auth-footer">
            <p>Already have an account? <Link to="/login">Sign in</Link></p>
          </div>
        </div>

        <div className="auth-features">
          <h2>Join Thousands of Happy Customers</h2>
          <ul>
            <li>
              <span className="icon">🎁</span>
              <div>
                <strong>Welcome Bonus</strong>
                <p>Get 10% off your first order</p>
              </div>
            </li>
            <li>
              <span className="icon">⚡</span>
              <div>
                <strong>Exclusive Deals</strong>
                <p>Member-only discounts & offers</p>
              </div>
            </li>
            <li>
              <span className="icon">📦</span>
              <div>
                <strong>Order Tracking</strong>
                <p>Real-time delivery updates</p>
              </div>
            </li>
            <li>
              <span className="icon">💬</span>
              <div>
                <strong>24/7 Support</strong>
                <p>Expert assistance anytime</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default Register