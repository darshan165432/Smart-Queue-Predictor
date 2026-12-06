
import { useEffect, useState } from 'react'
import { authHeaders } from '../auth/auth'

const API_URL = 'https://smart-queue-predictor.onrender.com'

interface Department {
  id: number
  name: string
}

interface Counter {
  id: number
  name: string
  counter_number: number
  department_id: number
  is_active: boolean
}

function Counters() {
  const [counters, setCounters] = useState<Counter[]>([])
  const [departments, setDepartments] = useState<Department[]>([])

  const [name, setName] = useState('')
  const [counterNumber, setCounterNumber] = useState('')
  const [departmentId, setDepartmentId] = useState('')

  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  async function loadData() {
    try {
      setLoading(true)

      const [counterResponse, departmentResponse] = await Promise.all([
        fetch(`${API_URL}/api/counters/`),
        fetch(`${API_URL}/api/departments/`)
      ])

      if (!counterResponse.ok || !departmentResponse.ok) {
        throw new Error('Unable to load data')
      }

      const counterData = await counterResponse.json()
      const departmentData = await departmentResponse.json()

      setCounters(counterData)
      setDepartments(departmentData)
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Something went wrong'
      )
    } finally {
      setLoading(false)
    }
  }

  async function addCounter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage('')

    try {
      const response = await fetch(`${API_URL}/api/counters/`, {
        method: 'POST',
        headers: {
          ...authHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name,
          counter_number: Number(counterNumber),
          department_id: Number(departmentId)
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to add counter')
      }

      setName('')
      setCounterNumber('')
      setDepartmentId('')
      setMessage('Counter added successfully!')

      await loadData()
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Something went wrong'
      )
    }
  }

  useEffect(() => {
    let cancelled = false

    async function fetchInitialData() {
      try {
        const [counterResponse, departmentResponse] = await Promise.all([
          fetch(`${API_URL}/api/counters/`),
          fetch(`${API_URL}/api/departments/`)
        ])

        if (!counterResponse.ok || !departmentResponse.ok) {
          throw new Error('Unable to load data')
        }

        const counterData = await counterResponse.json()
        const departmentData = await departmentResponse.json()

        if (!cancelled) {
          setCounters(counterData)
          setDepartments(departmentData)
        }
      } catch (error) {
        if (!cancelled) {
          setMessage(
            error instanceof Error ? error.message : 'Something went wrong'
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
    <div className="counter-page">
      <h1>Counter Management</h1>
      <p>View and manage service counters.</p>

      <form className="counter-form" onSubmit={addCounter}>
        <h2>Add New Counter</h2>

        <input
          type="text"
          placeholder="Counter name"
          value={name}
          onChange={e => setName(e.target.value)}
          required
        />

        <input
          type="number"
          placeholder="Counter number"
          min="1"
          value={counterNumber}
          onChange={e => setCounterNumber(e.target.value)}
          required
        />

        <select
          value={departmentId}
          onChange={e => setDepartmentId(e.target.value)}
          required
        >
          <option value="">Select Department</option>

          {departments.map(department => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </select>

        <button type="submit">Add Counter</button>
      </form>

      {message && <p className="counter-message">{message}</p>}

      <section className="counter-list">
        <h2>All Counters</h2>

        {loading ? (
          <p>Loading counters...</p>
        ) : counters.length === 0 ? (
          <p>No counters found.</p>
        ) : (
          counters.map(counter => (
            <div className="counter-card" key={counter.id}>
              <div>
                <h3>{counter.name}</h3>
                <p>Counter Number: {counter.counter_number}</p>
                <p>Department: {getDepartmentName(counter.department_id)}</p>
              </div>

              <span
                className={
                  counter.is_active ? 'status-active' : 'status-inactive'
                }
              >
                {counter.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
          ))
        )}
      </section>
    </div>
  )
}

export default Counters
