
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { authHeaders } from '../auth/auth'
import { useAuth } from '../auth/useAuth'
import { API_URL } from '../config'
import './CustomerPortal.css'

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
    <div className="customer-portal-page">
      <header className="customer-header">
        <div className="customer-brand">
          <div className="customer-brand-icon">S</div>
          <div>
            <h1>SmartQueue</h1>
            <span>Customer Portal</span>
          </div>
        </div>

        <button className="customer-logout" type="button" onClick={handleLogout}>
          Logout
        </button>
      </header>

      <main className="customer-main">
        <section className="customer-welcome">
          <div>
            <span className="customer-eyebrow">CUSTOMER DASHBOARD</span>
            <h2>Hello, {user?.full_name || 'Customer'}!</h2>
            <p>Welcome! Choose a department and get your queue token.</p>
          </div>
          <div className="welcome-decoration">✦</div>
        </section>

        {error && <div className="customer-error">{error}</div>}

        {success && (
          <section className="generated-token">
            <div className="token-success-icon">✓</div>
            <div>
              <span className="customer-eyebrow">YOUR TOKEN IS READY</span>
              <h2>Token #{success.token_number}</h2>
              <p>{getDepartmentName(success.department_id)}</p>
              <div className="generated-token-details">
                <span>
                  Estimated wait: <strong>{success.estimated_wait_minutes ?? 'Not available'} minutes</strong>
                </span>
                <span>
                  Status: <strong>{success.status}</strong>
                </span>
              </div>
            </div>
          </section>
        )}

        <section className="customer-form-card">
          <div className="section-heading">
            <div className="section-number">01</div>
            <div>
              <h2>Choose Your Department</h2>
              <p>Select the service you want to visit.</p>
            </div>
          </div>

          {loading ? (
            <p className="customer-message">Loading departments...</p>
          ) : departments.length === 0 ? (
            <p className="customer-message">No departments are currently available.</p>
          ) : (
            <div className="department-grid">
              {departments.map(department => (
                <button
                  className={`department-option ${departmentId === String(department.id) ? 'selected' : ''}`}
                  type="button"
                  key={department.id}
                  onClick={() => setDepartmentId(String(department.id))}
                  aria-pressed={departmentId === String(department.id)}
                >
                  <span className="department-icon">▦</span>
                  <span className="department-name">{department.name}</span>
                  <span className="department-description">
                    {department.description || 'Select this department for service'}
                  </span>
                  <span className="department-check">
                    {departmentId === String(department.id) ? '✓' : '+'}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="customer-form-divider" />

          <form onSubmit={handleGenerateToken}>
            <div className="section-heading">
              <div className="section-number">02</div>
              <div>
                <h2>Your Contact Details</h2>
                <p>Enter your phone number for contact purposes.</p>
              </div>
            </div>

            <label className="customer-field-label" htmlFor="customerPhone">
              Phone Number <span>(Optional)</span>
            </label>

            <div className="phone-input-wrapper">
              <span className="phone-country-code">+91</span>
              <input
                id="customerPhone"
                type="tel"
                placeholder="Enter your 10-digit mobile number"
                value={phone}
                onChange={event => setPhone(event.target.value)}
                minLength={10}
                maxLength={15}
                pattern="[0-9+]{10,15}"
                title="Enter 10 to 15 digits, optionally starting with +"
              />
            </div>

            <button
              className="generate-token-button"
              type="submit"
              disabled={creating || loading || departments.length === 0}
            >
              {creating ? 'Generating Your Token...' : 'Generate My Token →'}
            </button>

            <p className="form-footer-note">
              Please check your selected department before generating your token.
            </p>
          </form>
        </section>

        <section className="customer-history">
          <div className="history-heading">
            <div>
              <span className="customer-eyebrow">YOUR ACTIVITY</span>
              <h2>My Previous Tokens</h2>
            </div>
            <span className="history-count">{tokens.length} Tokens</span>
          </div>

          {loading ? (
            <p className="customer-message">Loading your tokens...</p>
          ) : tokens.length === 0 ? (
            <div className="empty-history">
              <span>▤</span>
              <h3>No tokens yet</h3>
              <p>Your generated queue tokens will appear here.</p>
            </div>
          ) : (
            <div className="history-list">
              {tokens.map(token => (
                <div className="history-token-card" key={token.id}>
                  <div className="history-token-number">
                    <span>Token</span>
                    <strong>#{token.token_number}</strong>
                  </div>
                  <div className="history-token-info">
                    <strong>{getDepartmentName(token.department_id)}</strong>
                    <span>{token.service_date}</span>
                  </div>
                  <div className="history-token-status">
                    <span className={`status-dot ${token.status.toLowerCase()}`} />
                    {token.status}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="customer-footer">
        © {new Date().getFullYear()} SmartQueue. All rights reserved.
      </footer>
    </div>
  )
}

export default CustomerPortal
