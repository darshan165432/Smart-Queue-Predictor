
import { useCallback, useEffect, useState } from 'react'
import { authHeaders } from '../auth/auth'
import { API_URL, WS_URL } from '../config'

interface Department {
  id: number
  name: string
}

interface Counter {
  id: number
  name: string
  department_id: number
  is_active: boolean
}

interface QueueToken {
  id: number
  token_number: number
  customer_name: string | null
  department_id: number
  counter_id: number | null
  status: string
}

interface QueueSummary {
  waiting: number
  serving: number
  completed: number
  total: number
}

function QueueManagement() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [counters, setCounters] = useState<Counter[]>([])
  const [tokens, setTokens] = useState<QueueToken[]>([])

  const [departmentId, setDepartmentId] = useState('')
  const [counterId, setCounterId] = useState('')

  const [summary, setSummary] = useState<QueueSummary>({
    waiting: 0,
    serving: 0,
    completed: 0,
    total: 0
  })

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // Refresh queue data after an action or WebSocket update
  const loadData = useCallback(async () => {
    try {
      const [departmentResponse, counterResponse, tokenResponse] =
        await Promise.all([
          fetch(`${API_URL}/api/departments/`),
          fetch(`${API_URL}/api/counters/`),
          fetch(`${API_URL}/api/tokens/`, {
            headers: authHeaders()
          })
        ])

      if (!departmentResponse.ok || !counterResponse.ok || !tokenResponse.ok) {
        throw new Error('Unable to load queue data')
      }

      const departmentData = await departmentResponse.json()
      const counterData = await counterResponse.json()
      const tokenData = await tokenResponse.json()

      setDepartments(departmentData)
      setCounters(counterData)
      setTokens(tokenData)

      if (departmentData.length > 0) {
        const selectedDepartment =
          departmentId || String(departmentData[0].id)

        setDepartmentId(selectedDepartment)

        const summaryResponse = await fetch(
          `${API_URL}/api/queue/summary/${selectedDepartment}`
        )

        if (summaryResponse.ok) {
          const summaryData = await summaryResponse.json()
          setSummary(summaryData)
        }
      }
    } catch {
      setError('Could not load queue data. Check the backend.')
    }
  }, [departmentId])

  // Load initial data
  useEffect(() => {
    let cancelled = false

    async function fetchInitialData() {
      try {
        const [departmentResponse, counterResponse, tokenResponse] =
          await Promise.all([
            fetch(`${API_URL}/api/departments/`),
            fetch(`${API_URL}/api/counters/`),
            fetch(`${API_URL}/api/tokens/`, {
              headers: authHeaders()
            })
          ])

        if (!departmentResponse.ok || !counterResponse.ok || !tokenResponse.ok) {
          throw new Error('Unable to load queue data')
        }

        const departmentData = await departmentResponse.json()
        const counterData = await counterResponse.json()
        const tokenData = await tokenResponse.json()

        if (cancelled) return

        setDepartments(departmentData)
        setCounters(counterData)
        setTokens(tokenData)

        if (departmentData.length > 0) {
          const selectedDepartment = String(departmentData[0].id)

          setDepartmentId(selectedDepartment)

          const summaryResponse = await fetch(
            `${API_URL}/api/queue/summary/${selectedDepartment}`
          )

          if (summaryResponse.ok) {
            const summaryData = await summaryResponse.json()

            if (!cancelled) {
              setSummary(summaryData)
            }
          }
        }
      } catch {
        if (!cancelled) {
          setError('Could not load queue data. Check the backend.')
        }
      }
    }

    void fetchInitialData()

    return () => {
      cancelled = true
    }
  }, [])

  // Connect to backend WebSocket for live queue updates
  useEffect(() => {
    const websocket = new WebSocket(WS_URL)

    websocket.onopen = () => {
      console.log('WebSocket connected successfully!')
    }

    websocket.onmessage = (event) => {
      const data = JSON.parse(event.data)

      console.log('Live queue update:', data)

      if (
        data.event === 'token_called' ||
        data.event === 'token_completed'
      ) {
        void loadData()
      }
    }

    websocket.onerror = () => {
      console.error('WebSocket connection error')
    }

    websocket.onclose = () => {
      console.log('WebSocket disconnected')
    }

    return () => {
      websocket.close()
    }
  }, [loadData])

  const filteredCounters = counters.filter(
    counter =>
      counter.department_id === Number(departmentId) &&
      counter.is_active
  )

  const filteredTokens = tokens.filter(
    token => token.department_id === Number(departmentId)
  )

  // Call the next waiting customer
  const callNextCustomer = async () => {
    if (!counterId) {
      setError('Please select a counter first.')
      return
    }

    setMessage('')
    setError('')

    try {
      const response = await fetch(
        `${API_URL}/api/queue/call-next/${counterId}`,
        {
          method: 'POST',
          headers: authHeaders()
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to call next customer')
      }

      setMessage(`Token #${data.token_number} called successfully!`)
      await loadData()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong'
      )
    }
  }

  // Complete customer service
  const completeCustomer = async (tokenId: number) => {
    setMessage('')
    setError('')

    try {
      const response = await fetch(
        `${API_URL}/api/queue/complete/${tokenId}`,
        {
          method: 'POST',
          headers: authHeaders()
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to complete service')
      }

      setMessage(`Token #${data.token_number} completed successfully!`)
      await loadData()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong'
      )
    }
  }

  // Permanently delete a completed token
  const deleteCompletedToken = async (
    tokenId: number,
    tokenNumber: number
  ) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete Token #${tokenNumber}? This action cannot be undone.`
    )

    if (!confirmed) return

    setMessage('')
    setError('')

    try {
      const response = await fetch(
        `${API_URL}/api/tokens/${tokenId}`,
        {
          method: 'DELETE',
          headers: authHeaders()
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to delete token')
      }

      setMessage(`Token #${tokenNumber} deleted successfully!`)
      await loadData()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong'
      )
    }
  }

  // Change selected department
  const changeDepartment = async (value: string) => {
    setDepartmentId(value)
    setCounterId('')

    setSummary({
      waiting: 0,
      serving: 0,
      completed: 0,
      total: 0
    })

    setError('')

    try {
      const response = await fetch(
        `${API_URL}/api/queue/summary/${value}`
      )

      if (response.ok) {
        setSummary(await response.json())
      }
    } catch {
      setError('Could not load department summary.')
    }
  }

  return (
    <div className="queue-page">
      <h1>Queue Management</h1>
      <p>Manage waiting customers and service counters.</p>

      <div className="queue-controls">
        <label>Select Department</label>

        <select
          value={departmentId}
          onChange={event => changeDepartment(event.target.value)}
        >
          {departments.map(department => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </select>

        <label>Select Counter</label>

        <select
          value={counterId}
          onChange={event => setCounterId(event.target.value)}
        >
          <option value="">Select Counter</option>

          {filteredCounters.map(counter => (
            <option key={counter.id} value={counter.id}>
              {counter.name}
            </option>
          ))}
        </select>

        <button onClick={callNextCustomer}>
          Call Next Customer
        </button>
      </div>

      {message && <p className="queue-success">{message}</p>}
      {error && <p className="queue-error">{error}</p>}

      <div className="queue-stats">
        <div className="queue-stat">
          <h2>{summary.waiting}</h2>
          <p>Waiting</p>
        </div>

        <div className="queue-stat">
          <h2>{summary.serving}</h2>
          <p>Serving</p>
        </div>

        <div className="queue-stat">
          <h2>{summary.completed}</h2>
          <p>Completed</p>
        </div>
      </div>

      <div className="queue-list">
        <h2>Current Queue</h2>

        {filteredTokens.length === 0 ? (
          <p>No tokens found for this department.</p>
        ) : (
          filteredTokens.map(token => (
            <div className="queue-card" key={token.id}>
              <div>
                <h3>Token #{token.token_number}</h3>

                <p>
                  Customer: {token.customer_name || 'Walk-in'}
                </p>

                <p>Status: {token.status}</p>
              </div>

              {token.status === 'serving' && (
                <button onClick={() => completeCustomer(token.id)}>
                  Complete Service
                </button>
              )}

              {token.status === 'completed' && (
                <button
                  onClick={() =>
                    deleteCompletedToken(token.id, token.token_number)
                  }
                >
                  Delete Token
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default QueueManagement
