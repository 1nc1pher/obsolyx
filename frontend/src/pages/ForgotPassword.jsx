import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import './Auth.css'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      await api.post('/users/forgot-password', { email })
      setSubmitted(true)
    } catch (err) {
      if (err.response?.status === 429) {
        setError('Too many requests. Please wait a few minutes before trying again.')
      } else if (err.response?.data?.errors) {
        setError(err.response.data.errors.map(e => e.msg).join('. '))
      } else {
        setError(err.response?.data?.message || 'Something went wrong. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-container" style={{ gridTemplateColumns: '1fr' , maxWidth: '500px' }}>
        <div className="auth-card">
          <div className="auth-header">
            <Link to="/" className="auth-logo">
              <span className="logo-icon">🖥️</span>
              <span className="logo-text">Obsolyx</span>
            </Link>

            {submitted ? (
              <>
                <div className="reset-success-icon">
                  <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--success-color)" strokeWidth="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                </div>
                <h1>Check Your Email</h1>
                <p>If an account exists with <strong>{email}</strong>, we've sent password reset instructions to that address.</p>
              </>
            ) : (
              <>
                <h1>Forgot Password?</h1>
                <p>No worries! Enter your email address and we'll send you a link to reset your password.</p>
              </>
            )}
          </div>

          {submitted ? (
            <div className="reset-submitted-info">
              <div className="reset-info-card">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="16" x2="12" y2="12"/>
                  <line x1="12" y1="8" x2="12.01" y2="8"/>
                </svg>
                <div>
                  <strong>Didn't receive the email?</strong>
                  <ul>
                    <li>Check your spam or junk folder</li>
                    <li>Make sure you entered the correct email</li>
                    <li>The link expires in 1 hour</li>
                  </ul>
                </div>
              </div>

              <button
                className="btn btn-primary btn-auth"
                onClick={() => { setSubmitted(false); setEmail('') }}
              >
                Try Another Email
              </button>

              <div className="auth-footer">
                <p>Remember your password? <Link to="/login">Back to Sign In</Link></p>
              </div>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              {error && <div className="error-message">{error}</div>}

              <div className="form-group">
                <label htmlFor="email">Email Address</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError('') }}
                  placeholder="Enter your registered email"
                  required
                  autoFocus
                />
              </div>

              <button type="submit" className="btn btn-primary btn-auth" disabled={loading}>
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>

              <div className="auth-footer">
                <p>Remember your password? <Link to="/login">Back to Sign In</Link></p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

export default ForgotPassword
