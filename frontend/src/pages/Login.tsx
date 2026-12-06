
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveAuth, type LoginResponse } from '../auth/auth'
import { useAuth } from '../auth/useAuth'
import { API_URL } from '../config'
import './PasswordPages.css'

function Login() {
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
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          password
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Login failed')
      }

      const loginData = data as LoginResponse

      if (
        loginData.user.role !== 'admin' &&
        loginData.user.role !== 'staff'
      ) {
        throw new Error(
          'This login is only for admin and staff accounts.'
        )
      }

      saveAuth(loginData)
      setUser(loginData.user)

      navigate('/', { replace: true })
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong'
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
        <div className="password-icon">🛡️</div>

        <span className="password-eyebrow">MANAGEMENT PORTAL</span>
        <h1>Admin Login</h1>

        <p className="password-description">
          Sign in securely to manage departments, counters and queue operations.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Email Address</label>

          <input
            id="email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            autoComplete="username"
            required
          />

          <label htmlFor="password">Password</label>

          <div className="password-input-wrapper">
            <input
              id="password"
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

          {error && (
            <div className="password-error">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Admin / Staff Login →'}
          </button>
        </form>

        <div className="password-back-link">
          <p>
            Customer? <a href="/customer-login">Customer Login</a>
          </p>
        </div>
      </main>

      <footer className="password-footer">
        © {new Date().getFullYear()} SmartQueue. All rights reserved.
      </footer>
    </div>
  )
}

export default Login
