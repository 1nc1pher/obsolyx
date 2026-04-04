import { useState, useMemo } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import api from '../services/api'
import './Auth.css'

function ResetPassword() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token')

  const [formData, setFormData] = useState({ password: '', confirmPassword: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Password strength calculation
  const passwordStrength = useMemo(() => {
    const pw = formData.password
    if (!pw) return { score: 0, label: '', color: '' }
    let score = 0
    if (pw.length >= 8) score++
    if (pw.length >= 12) score++
    if (/[A-Z]/.test(pw)) score++
    if (/[0-9]/.test(pw)) score++
    if (/[^A-Za-z0-9]/.test(pw)) score++

    if (score <= 1) return { score: 1, label: 'Weak', color: '#ef4444' }
    if (score <= 2) return { score: 2, label: 'Fair', color: '#f59e0b' }
    if (score <= 3) return { score: 3, label: 'Good', color: '#3b82f6' }
    return { score: 4, label: 'Strong', color: '#22c55e' }
  }, [formData.password])

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (!/[a-zA-Z]/.test(formData.password) || !/[0-9]/.test(formData.password)) {
      setError('Password must contain at least one letter and one number.')
      return
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      await api.post('/users/reset-password', {
        token,
        password: formData.password
      })
      setSuccess(true)
    } catch (err) {
      if (err.response?.data?.errors) {
        setError(err.response.data.errors.map(e => e.msg).join('. '))
      } else {
        setError(err.response?.data?.message || 'Reset failed. The link may have expired.')
      }
    } finally {
      setLoading(false)
    }
  }

  // No token in URL
  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-container" style={{ gridTemplateColumns: '1fr', maxWidth: '500px' }}>
          <div className="auth-card">
            <div className="auth-header">
              <Link to="/" className="auth-logo">
                <span className="logo-icon">🖥️</span>
                <span className="logo-text">Obsolyx</span>
              </Link>
              <div className="reset-success-icon">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="15" y1="9" x2="9" y2="15"/>
                  <line x1="9" y1="9" x2="15" y2="15"/>
                </svg>
              </div>
              <h1>Invalid Reset Link</h1>
              <p>This password reset link is invalid or missing a token. Please request a new one.</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <Link to="/forgot-password" className="btn btn-primary btn-auth" style={{ textAlign: 'center', textDecoration: 'none' }}>
                Request New Link
              </Link>
              <div className="auth-footer">
                <p>Remember your password? <Link to="/login">Back to Sign In</Link></p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Success state
  if (success) {
    return (
      <div className="auth-page">
        <div className="auth-container" style={{ gridTemplateColumns: '1fr', maxWidth: '500px' }}>
          <div className="auth-card">
            <div className="auth-header">
              <Link to="/" className="auth-logo">
                <span className="logo-icon">🖥️</span>
                <span className="logo-text">Obsolyx</span>
              </Link>
              <div className="reset-success-icon">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--success-color)" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
              </div>
              <h1>Password Reset!</h1>
              <p>Your password has been successfully updated. You can now sign in with your new password.</p>
            </div>
            <button
              className="btn btn-primary btn-auth"
              onClick={() => navigate('/login')}
            >
              Go to Sign In
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Reset form
  return (
    <div className="auth-page">
      <div className="auth-container" style={{ gridTemplateColumns: '1fr', maxWidth: '500px' }}>
        <div className="auth-card">
          <div className="auth-header">
            <Link to="/" className="auth-logo">
              <span className="logo-icon">🖥️</span>
              <span className="logo-text">Obsolyx</span>
            </Link>
            <h1>Set New Password</h1>
            <p>Choose a strong password for your account</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {error && <div className="error-message">{error}</div>}

            <div className="form-group">
              <label htmlFor="password">New Password</label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="At least 8 characters"
                required
                autoFocus
              />
              {formData.password && (
                <div className="password-strength">
                  <div className="strength-bars">
                    {[1, 2, 3, 4].map(i => (
                      <div
                        key={i}
                        className="bar"
                        style={{ background: i <= passwordStrength.score ? passwordStrength.color : undefined }}
                      />
                    ))}
                  </div>
                  <span style={{ color: passwordStrength.color }}>{passwordStrength.label}</span>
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
                placeholder="Re-enter your password"
                required
              />
              {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                <span className="field-error">Passwords do not match</span>
              )}
              {formData.confirmPassword && formData.password === formData.confirmPassword && formData.password.length > 0 && (
                <span style={{ fontSize: '12px', color: 'var(--success-color)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
                  Passwords match
                </span>
              )}
            </div>

            <div className="reset-info-card" style={{ marginBottom: 0 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              <div>
                <strong>Password requirements</strong>
                <ul>
                  <li style={{ color: formData.password.length >= 8 ? 'var(--success-color)' : undefined }}>
                    At least 8 characters
                  </li>
                  <li style={{ color: /[a-zA-Z]/.test(formData.password) && /[0-9]/.test(formData.password) ? 'var(--success-color)' : undefined }}>
                    Contains a letter and a number
                  </li>
                </ul>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-auth"
              disabled={loading || formData.password !== formData.confirmPassword || formData.password.length < 8}
            >
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>

            <div className="auth-footer">
              <p>Remember your password? <Link to="/login">Back to Sign In</Link></p>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default ResetPassword
