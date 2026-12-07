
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
  service_date: string
  created_at?: string
}

interface QueueSummary {
  waiting: number
  serving: number
  completed: number
  total_tokens: number
}

const initialSummary: QueueSummary = {
  waiting: 0,
  serving: 0,
  completed: 0,
  total_tokens: 0
}

// Sort tokens by original service date and FIFO order.
const compareTokenDate = (a: QueueToken, b: QueueToken) => {
  const dateComparison = a.service_date.localeCompare(b.service_date)

  if (dateComparison !== 0) {
    return dateComparison
  }

  if (a.token_number !== b.token_number) {
    return a.token_number - b.token_number
  }

  return (a.created_at || '').localeCompare(b.created_at || '')
}

function QueueManagement() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [counters, setCounters] = useState<Counter[]>([])
  const [tokens, setTokens] = useState<QueueToken[]>([])

  const [departmentId, setDepartmentId] = useState('')
  const [counterId, setCounterId] = useState('')

  const [summary, setSummary] = useState<QueueSummary>(initialSummary)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // Refresh all queue data.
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

      if (
        !departmentResponse.ok ||
        !counterResponse.ok ||
        !tokenResponse.ok
      ) {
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

        if (!departmentId) {
          setDepartmentId(selectedDepartment)
        }

        const summaryResponse = await fetch(
          `${API_URL}/api/queue/summary/${selectedDepartment}`
        )

        if (summaryResponse.ok) {
          const summaryData = await summaryResponse.json()
          setSummary(summaryData)
        }
      } else {
        setSummary(initialSummary)
      }

      setError('')
    } catch {
      setError('Could not load queue data. Check the backend.')
    }
  }, [departmentId])

  // Load initial queue data.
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

        if (
          !departmentResponse.ok ||
          !counterResponse.ok ||
          !tokenResponse.ok
        ) {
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

  // Connect to backend WebSocket for live queue updates.
  useEffect(() => {
    const websocket = new WebSocket(WS_URL)

    websocket.onopen = () => {
      console.log('WebSocket connected successfully!')
    }

    websocket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)

        console.log('Live queue update:', data)

        if (
          data.event === 'token_called' ||
          data.event === 'token_completed'
        ) {
          void loadData()
        }
      } catch {
        console.error('Invalid WebSocket message')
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

  // Get active counters for the selected department.
  const filteredCounters = counters.filter(
    counter =>
      counter.department_id === Number(departmentId) &&
      counter.is_active
  )

  // Get every token belonging to the selected department.
  // Old tokens are intentionally not filtered out.
  const departmentTokens = tokens.filter(
    token => token.department_id === Number(departmentId)
  )

  // Display serving tokens first, waiting tokens in FIFO order,
  // and completed tokens last.
  const filteredTokens = [...departmentTokens].sort((a, b) => {
    const statusOrder: Record<string, number> = {
      serving: 0,
      waiting: 1,
      completed: 2
    }

    const statusComparison =
      (statusOrder[a.status] ?? 3) -
      (statusOrder[b.status] ?? 3)

    if (statusComparison !== 0) {
      return statusComparison
    }

    return compareTokenDate(a, b)
  })

  // Call the next waiting customer.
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

  // Complete customer service.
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

  // Permanently delete a completed token.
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

  // Change selected department.
  const changeDepartment = async (value: string) => {
    setDepartmentId(value)
    setCounterId('')
    setSummary(initialSummary)
    setError('')

    try {
      const response = await fetch(
        `${API_URL}/api/queue/summary/${value}`
      )

      if (response.ok) {
        setSummary(await response.json())
      } else {
        throw new Error('Unable to load department summary')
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

                <p>
                  Service Date: {token.service_date}
                </p>

                {token.status === 'serving' && (
                  <p>Counter ID: {token.counter_id ?? 'Not assigned'}</p>
                )}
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
