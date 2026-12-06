
import { useEffect, useState } from 'react'
import { authHeaders } from '../auth/auth'

const API_URL = 'https://smart-queue-predictor.onrender.com'

interface Department {
  id: number
  name: string
}

interface Token {
  id: number
  token_number: number
  customer_name: string | null
  customer_phone: string | null
  department_id: number
  status: string
  estimated_wait_minutes: number | null
}

function Tokens() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [tokens, setTokens] = useState<Token[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadData() {
    try {
      setError('')

      const [departmentResponse, tokenResponse] = await Promise.all([
        fetch(`${API_URL}/api/departments/`),
        fetch(`${API_URL}/api/tokens/`, {
          headers: authHeaders()
        })
      ])

      if (!departmentResponse.ok || !tokenResponse.ok) {
        throw new Error('Unable to load token data')
      }

      const departmentData = await departmentResponse.json()
      const tokenData = await tokenResponse.json()

      setDepartments(departmentData)
      setTokens(tokenData)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load data. Check that the backend is running.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function fetchInitialData() {
      try {
        const [departmentResponse, tokenResponse] = await Promise.all([
          fetch(`${API_URL}/api/departments/`),
          fetch(`${API_URL}/api/tokens/`, {
            headers: authHeaders()
          })
        ])

        if (!departmentResponse.ok || !tokenResponse.ok) {
          throw new Error('Unable to load token data')
        }

        const departmentData = await departmentResponse.json()
        const tokenData = await tokenResponse.json()

        if (!cancelled) {
          setDepartments(departmentData)
          setTokens(tokenData)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load token data.'
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void fetchInitialData()

    return () => {
      cancelled = true
    }
  }, [])

  function getDepartmentName(id: number) {
    return departments.find(department => department.id === id)?.name
      || 'Unknown Department'
  }

  return (
    <div className="token-page">
      <h1>Token Management</h1>
      <p>View and manage customer queue tokens.</p>

      {error && <p className="token-error">{error}</p>}

      <div className="token-list">
        <div className="token-list-header">
          <h2>All Generated Tokens</h2>
          <button type="button" onClick={loadData}>
            Refresh Tokens
          </button>
        </div>

        {loading ? (
          <p>Loading tokens...</p>
        ) : tokens.length === 0 ? (
          <p>No tokens generated yet.</p>
        ) : (
          tokens.map(token => (
            <div className="token-card" key={token.id}>
              <div>
                <h3>Token #{token.token_number}</h3>
                <p>Customer: {token.customer_name || 'Walk-in'}</p>
                <p>Phone: {token.customer_phone || 'Not provided'}</p>
                <p>Department: {getDepartmentName(token.department_id)}</p>
                <p>
                  Estimated Wait:{' '}
                  {token.estimated_wait_minutes ?? 'Not calculated'} minutes
                </p>
              </div>

              <span className={`token-status ${token.status}`}>
                {token.status}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default Tokens
