
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { authHeaders } from '../auth/auth'
import { useAuth } from '../auth/useAuth'

const API_URL = 'https://smart-queue-predictor.onrender.com'

interface Department {
  id: number
  name: string
  description: string
  is_active: boolean
}

interface Token {
  id: number
  token_number: number
  customer_name: string | null
  customer_phone: string | null
  department_id: number
  status: string
  estimated_wait_minutes: number | null
  service_date: string
  created_at: string
}

function CustomerPortal() {
  const navigate = useNavigate()
  const { user, logoutUser } = useAuth()

  const [departments, setDepartments] = useState<Department[]>([])
  const [tokens, setTokens] = useState<Token[]>([])
  const [departmentId, setDepartmentId] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<Token | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadData() {
      try {
        const [departmentResponse, tokenResponse] = await Promise.all([
          fetch(`${API_URL}/api/departments/`),
          fetch(`${API_URL}/api/tokens/my-tokens`, {
            headers: authHeaders()
          })
        ])

        if (!departmentResponse.ok || !tokenResponse.ok) {
          throw new Error('Unable to load customer portal data.')
        }

        const departmentData: Department[] = await departmentResponse.json()
        const tokenData: Token[] = await tokenResponse.json()

        if (!cancelled) {
          setDepartments(departmentData.filter(item => item.is_active))
          setTokens(tokenData)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load data.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadData()

    return () => {
      cancelled = true
    }
  }, [])

  const handleGenerateToken = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSuccess(null)

    if (!departmentId) {
      setError('Please select a department.')
      return
    }

    setCreating(true)

    try {
      const response = await fetch(`${API_URL}/api/tokens/`, {
        method: 'POST',
        headers: {
          ...authHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          department_id: Number(departmentId),
          customer_phone: phone.trim() || null
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Could not generate token.')
      }

      const newToken = data as Token
      setSuccess(newToken)
      setTokens(previous => [newToken, ...previous])
      setPhone('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setCreating(false)
    }
  }

  const handleLogout = () => {
    logoutUser()
    navigate('/customer-login', { replace: true })
  }

  function getDepartmentName(id: number) {
    return departments.find(item => item.id === id)?.name || 'Department'
  }

  return (
    <div className="login-page">
      <div className="login-card" style={{ width: 'min(650px, 95%)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <h1>SmartQueue</h1>
            <h2>Customer Portal</h2>
            <p>Welcome, {user?.full_name}!</p>
          </div>

          <button type="button" onClick={handleLogout}>
            Logout
          </button>
        </div>

        <hr />

        <h2>Generate Queue Token</h2>
        <p>Select a department to join its queue.</p>

        {error && <p className="login-error">{error}</p>}

        {success && (
          <div className="welcome-card">
            <h2>Token Generated Successfully!</h2>
            <h1>Token #{success.token_number}</h1>
            <p>Department: {getDepartmentName(success.department_id)}</p>
            <p>
              Estimated waiting time: {success.estimated_wait_minutes ?? 'Not available'} minutes
            </p>
            <p>Status: {success.status}</p>
          </div>
        )}

        <form onSubmit={handleGenerateToken}>
          <label htmlFor="department">Select Department</label>
          <select
            id="department"
            value={departmentId}
            onChange={event => setDepartmentId(event.target.value)}
            required
          >
            <option value="">Choose a department</option>
            {departments.map(department => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>

          <label htmlFor="phone">Phone Number</label>
          <input
            id="phone"
            type="tel"
            placeholder="Enter your phone number"
            value={phone}
            onChange={event => setPhone(event.target.value)}
            minLength={10}
            maxLength={15}
            pattern="[0-9+]{10,15}"
            title="Enter 10 to 15 digits, optionally starting with +"
          />

          <button type="submit" disabled={creating || loading || departments.length === 0}>
            {creating ? 'Generating Token...' : 'Generate My Token'}
          </button>
        </form>

        <hr />

        <h2>My Previous Tokens</h2>

        {loading ? (
          <p>Loading your tokens...</p>
        ) : tokens.length === 0 ? (
          <p>You have not generated any tokens yet.</p>
        ) : (
          tokens.map(token => (
            <div className="token-card" key={token.id}>
              <h3>Token #{token.token_number}</h3>
              <p>Department: {getDepartmentName(token.department_id)}</p>
              <p>Status: {token.status}</p>
              <p>
                Estimated wait: {token.estimated_wait_minutes ?? 'Not available'} minutes
              </p>
              <p>Date: {token.service_date}</p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default CustomerPortal
