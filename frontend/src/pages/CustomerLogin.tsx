
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { saveAuth, type LoginResponse } from '../auth/auth'
import { useAuth } from '../auth/useAuth'
import { API_URL } from '../config'
import './PasswordPages.css'

function CustomerLogin() {
  const navigate = useNavigate()
  const { setUser } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Login failed')
      }

      const loginData = data as LoginResponse

      if (loginData.user.role !== 'customer') {
        throw new Error('This login is only for customer accounts.')
      }

      saveAuth(loginData)
      setUser(loginData.user)
      navigate('/customer', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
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
        <div className="password-icon">👤</div>

        <span className="password-eyebrow">CUSTOMER PORTAL</span>
        <h1>Welcome Back!</h1>

        <p className="password-description">
          Sign in to generate and track your queue tokens.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="customerEmail">Email Address</label>

          <input
            id="customerEmail"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            autoComplete="email"
            required
          />

          <label htmlFor="customerPassword">Password</label>

          <div className="password-input-wrapper">
            <input
              id="customerPassword"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              autoComplete="current-password"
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

          <p className="forgot-password-link">
            <Link to="/forgot-password">Forgot Password?</Link>
          </p>

          {error && (
            <div className="password-error">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Customer Login →'}
          </button>
        </form>

        <div className="password-back-link">
          <p>
            New customer? <Link to="/register">Create Account</Link>
          </p>

          <p>
            Staff or admin? <Link to="/login">Admin Login</Link>
          </p>
        </div>
      </main>

      <footer className="password-footer">
        © {new Date().getFullYear()} SmartQueue. All rights reserved.
      </footer>
    </div>
  )
}

export default CustomerLogin
