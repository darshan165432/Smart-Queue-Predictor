
import { useEffect, useState } from 'react'

const API_URL = 'http://127.0.0.1:8000'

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

  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [departmentId, setDepartmentId] = useState('')

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadData = async () => {
    try {
      const [departmentResponse, tokenResponse] = await Promise.all([
        fetch(`${API_URL}/api/departments/`),
        fetch(`${API_URL}/api/tokens/`)
      ])

      if (!departmentResponse.ok || !tokenResponse.ok) {
        throw new Error('Unable to load data')
      }

      const departmentData = await departmentResponse.json()
      const tokenData = await tokenResponse.json()

      setDepartments(departmentData)
      setTokens(tokenData)
    } catch {
      setError('Could not load data. Check that the backend is running.')
    }
  }

  useEffect(() => {
  let cancelled = false

  async function fetchInitialData() {
    try {
      const [departmentResponse, tokenResponse] = await Promise.all([
        fetch(`${API_URL}/api/departments/`),
        fetch(`${API_URL}/api/tokens/`)
      ])

      if (!departmentResponse.ok || !tokenResponse.ok) {
        throw new Error('Unable to load data')
      }

      const departmentData = await departmentResponse.json()
      const tokenData = await tokenResponse.json()

      if (!cancelled) {
        setDepartments(departmentData)
        setTokens(tokenData)
      }
    } catch {
      if (!cancelled) {
        setError('Could not load data. Check that the backend is running.')
      }
    }
  }

  void fetchInitialData()

  return () => {
    cancelled = true
  }
}, [])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    setError('')

    try {
      const response = await fetch(`${API_URL}/api/tokens/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          customer_name: customerName,
          customer_phone: customerPhone,
          department_id: Number(departmentId)
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to generate token')
      }

      setMessage(`Token generated successfully! Token number: ${data.token_number}`)

      setCustomerName('')
      setCustomerPhone('')
      setDepartmentId('')

      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  const getDepartmentName = (id: number) => {
    return departments.find(department => department.id === id)?.name || 'Unknown'
  }

  return (
    <div className="token-page">
      <h1>Token Management</h1>
      <p>Generate and manage customer queue tokens.</p>

      <div className="token-form">
        <h2>Generate New Token</h2>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Customer Name"
            value={customerName}
            onChange={event => setCustomerName(event.target.value)}
          />

          <input
            type="tel"
            placeholder="Phone Number"
            value={customerPhone}
            onChange={event => setCustomerPhone(event.target.value)}
          />

          <select
            value={departmentId}
            onChange={event => setDepartmentId(event.target.value)}
            required
          >
            <option value="">Select Department</option>
            {departments.map(department => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>

          <button type="submit">Generate Token</button>
        </form>
      </div>

      {message && <p className="token-success">{message}</p>}
      {error && <p className="token-error">{error}</p>}

      <div className="token-list">
        <h2>All Generated Tokens</h2>

        {tokens.length === 0 ? (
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
