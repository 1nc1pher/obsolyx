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
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [socialLoading, setSocialLoading] = useState('')
  const [passwordStrength, setPasswordStrength] = useState(0)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  // Handle successful registration redirect
  const handleSuccessfulAuth = useCallback((userData) => {
    if (userData.is_delivery_man) {
      navigate('/delivery-dashboard')
      return
    }
    if (userData.is_admin) {
      navigate('/admin')
      return
    }
    navigate('/dashboard')
  }, [navigate])

  useEffect(() => {
    if (user) {
      if (user.is_delivery_man) {
        navigate('/delivery-dashboard')
        return
      }
      if (user.is_admin) {
        navigate('/admin')
        return
      }
      navigate('/dashboard')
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
        password: formData.password
      })
      
      handleSuccessfulAuth(userData)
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

          {/* Account Type Toggle removed — admin accounts are invite-only */}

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
              <div className="password-input-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a strong password"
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
              <div className="password-input-wrap">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Confirm your password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  title={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? (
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
              {loading ? 'Creating Account...' : 'Create Account'}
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