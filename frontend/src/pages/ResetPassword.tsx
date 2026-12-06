
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { API_URL } from '../config'
import './PasswordPages.css'

function ResetPassword() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setMessage('')
    setError('')

    if (!token) {
      setError('Invalid password reset link.')
      return
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(
        `${API_URL}/api/auth/reset-password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            token,
            new_password: password
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Password reset failed')
      }

      setMessage(data.message)

      setTimeout(() => {
        navigate('/customer-login')
      }, 2000)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="password-page">
      <div className="password-brand">
        <div className="password-brand-icon">S</div>
        <span>SmartQueue</span>
      </div>

      <main className="password-card">
        <div className="password-icon">🔒</div>

        <span className="password-eyebrow">ACCOUNT SECURITY</span>
        <h1>Reset Password</h1>

        <p className="password-description">
          Create a strong new password for your SmartQueue customer account.
        </p>

        {!token && (
          <div className="password-error">
            Invalid password reset link. Please request a new reset link.
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label htmlFor="newPassword">New Password</label>

          <div className="password-input-wrapper">
            <input
              id="newPassword"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter new password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              minLength={8}
              required
            />

            <button
              className="password-visibility"
              type="button"
              onClick={() => setShowPassword(previous => !previous)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          <p className="password-hint">Use at least 8 characters.</p>

          <label htmlFor="confirmPassword">Confirm Password</label>

          <div className="password-input-wrapper">
            <input
              id="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={event => setConfirmPassword(event.target.value)}
              minLength={8}
              required
            />

            <button
              className="password-visibility"
              type="button"
              onClick={() => setShowConfirmPassword(previous => !previous)}
              aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
            >
              {showConfirmPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          {message && (
            <div className="password-success">
              <span>✓</span>
              <p>{message} Redirecting to login...</p>
            </div>
          )}

          {error && (
            <div className="password-error">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading || !token || Boolean(message)}>
            {loading ? 'Updating Password...' : 'Update Password →'}
          </button>
        </form>

        <div className="password-back-link">
          <Link to="/customer-login">← Back to Customer Login</Link>
        </div>
      </main>

      <footer className="password-footer">
        © {new Date().getFullYear()} SmartQueue. All rights reserved.
      </footer>
    </div>
  )
}

export default ResetPassword
