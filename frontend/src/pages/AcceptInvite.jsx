import { useState, useEffect, useMemo, useContext } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import api from '../services/api'
import './Auth.css'

function AcceptInvite() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user, handleAuthSuccess } = useContext(AuthContext)
  const token = searchParams.get('token')

  // Invite validation state
  const [invite, setInvite] = useState(null) // { email, role_name }
  const [validating, setValidating] = useState(true)
  const [validationError, setValidationError] = useState('')

  // Accept form state
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    password: '',
    confirmPassword: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Validate the token on mount
  useEffect(() => {
    if (!token) {
      setValidating(false)
      return
    }
    const validate = async () => {
      try {
        const { data } = await api.get(`/admin/invite/validate?token=${token}`)
        setInvite(data.invite)
      } catch (err) {
        setValidationError(err.response?.data?.message || 'This invite link is invalid or has expired.')
      } finally {
        setValidating(false)
      }
    }
    validate()
  }, [token])

  // Password strength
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

    if (!formData.first_name.trim() || !formData.last_name.trim()) {
      setError('First and last name are required.')
      return
    }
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
      const { data } = await api.post('/admin/invite/accept', {
        token,
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        password: formData.password
      })

      // Auto-login: persist user + token via AuthContext
      if (data.token && data.user) {
        handleAuthSuccess(data.user, data.token)
      }
      setSuccess(true)
    } catch (err) {
      if (err.response?.data?.errors) {
        setError(err.response.data.errors.map(e => e.msg).join('. '))
      } else {
        setError(err.response?.data?.message || 'Failed to accept invite. The link may have expired.')
      }
    } finally {
      setLoading(false)
    }
  }

  // ── Loading state ───────────────────────────────────────────────────
  if (validating) {
    return (
      <div className="auth-page">
        <div className="auth-container" style={{ gridTemplateColumns: '1fr', maxWidth: '500px' }}>
          <div className="auth-card" style={{ textAlign: 'center', padding: '60px 32px' }}>
            <div className="loading-spinner" style={{ margin: '0 auto 16px' }} />
            <p style={{ color: 'var(--text-secondary)' }}>Validating your invite...</p>
          </div>
        </div>
      </div>
    )
  }

  // ── No token or invalid token ──────────────────────────────────────
  if (!token || validationError) {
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
              <h1>Invalid Invite Link</h1>
              <p>{validationError || 'This invite link is invalid or missing a token.'}</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <Link to="/login" className="btn btn-primary btn-auth" style={{ textAlign: 'center', textDecoration: 'none' }}>
                Go to Sign In
              </Link>
              <div className="auth-footer">
                <p>Contact your administrator for a new invite link.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const invitedRole = String(invite?.role_name || '').toLowerCase()
  const isDeliveryInvite = invitedRole === 'delivery_man' || invitedRole === 'delivery'
  const successRedirectPath = isDeliveryInvite ? '/delivery-dashboard' : '/admin'
  const successCtaLabel = isDeliveryInvite ? 'Go to Delivery Dashboard' : 'Go to Admin Dashboard'

  // ── Success state ──────────────────────────────────────────────────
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
              <h1>Welcome to the Team!</h1>
              <p>Your account has been set up as <strong>{invite?.role_name}</strong>. You're all set to get started.</p>
            </div>
            <button
              className="btn btn-primary btn-auth"
              onClick={() => navigate(successRedirectPath)}
            >
              {successCtaLabel}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Accept invite form ─────────────────────────────────────────────
  return (
    <div className="auth-page">
      <div className="auth-container" style={{ gridTemplateColumns: '1fr', maxWidth: '500px' }}>
        <div className="auth-card">
          <div className="auth-header">
            <Link to="/" className="auth-logo">
              <span className="logo-icon">🖥️</span>
              <span className="logo-text">Obsolyx</span>
            </Link>
            <h1>Join the Obsolyx Team</h1>
            <p>
              You've been invited as{' '}
              <span style={{
                display: 'inline-block',
                background: 'var(--primary-light, #ede9fe)',
                color: 'var(--primary-color, #6366f1)',
                padding: '2px 10px',
                borderRadius: '4px',
                fontWeight: 600,
                fontSize: '13px'
              }}>
                {invite?.role_name}
              </span>
            </p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {error && <div className="error-message">{error}</div>}

            {/* Email (read-only) */}
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={invite?.email || ''}
                disabled
                style={{ cursor: 'not-allowed' }}
              />
            </div>

            {/* Name fields */}
            <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label htmlFor="first_name">First Name</label>
                <input
                  type="text"
                  id="first_name"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  placeholder="John"
                  required
                  autoFocus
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
                  placeholder="Doe"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="At least 8 characters"
                required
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
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  Passwords match
                </span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-auth"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="loading-spinner" style={{ width: '18px', height: '18px' }} />
                  Setting up your account...
                </>
              ) : (
                'Accept Invite & Create Account'
              )}
            </button>
          </form>

          <div className="auth-footer">
            <p>Already have an account? <Link to="/login">Sign In</Link></p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AcceptInvite
