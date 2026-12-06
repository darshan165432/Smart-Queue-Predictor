
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { saveAuth, type LoginResponse } from '../auth/auth'
import { useAuth } from '../auth/useAuth'

const API_URL = 'https://smart-queue-predictor.onrender.com'

function CustomerLogin() {
  const navigate = useNavigate()
  const { setUser } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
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
    <div className="login-page">
      <div className="login-card">
        <h1>SmartQueue</h1>
        <h2>Customer Login</h2>
        <p>Sign in to generate and track your queue tokens.</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="customerEmail">Email Address</label>
          <input
            id="customerEmail"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            required
          />

          <label htmlFor="customerPassword">Password</label>
          <input
            id="customerPassword"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={event => setPassword(event.target.value)}
            required
          />

          {error && <p className="login-error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Customer Login'}
          </button>
        </form>

        <p>
          New customer? <Link to="/register">Create Account</Link>
        </p>

        <p>
          Staff or admin? <Link to="/login">Admin Login</Link>
        </p>
      </div>
    </div>
  )
}

export default CustomerLogin
