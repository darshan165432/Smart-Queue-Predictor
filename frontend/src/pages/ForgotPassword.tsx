
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { API_URL } from '../config'
import './PasswordPages.css'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setMessage('')
    setError('')
    setLoading(true)

    try {
      const response = await fetch(
        `${API_URL}/api/auth/forgot-password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ email })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Request failed')
      }

      setMessage(data.message)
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
        <div className="password-icon">✉</div>

        <span className="password-eyebrow">ACCOUNT RECOVERY</span>
        <h1>Forgot Password?</h1>

        <p className="password-description">
          Don't worry! Enter your registered email address
          and we'll send you a link to reset your password.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="forgotEmail">Email Address</label>

          <input
            id="forgotEmail"
            type="email"
            placeholder="Enter your registered email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            required
          />

          {message && (
            <div className="password-success">
              <span>✓</span>
              <p>{message}</p>
            </div>
          )}

          {error && (
            <div className="password-error">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}>
            {loading ? 'Sending Reset Link...' : 'Send Reset Link →'}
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

export default ForgotPassword
