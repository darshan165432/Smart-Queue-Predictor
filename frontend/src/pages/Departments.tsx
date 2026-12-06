
import { useEffect, useState } from 'react'
import { authHeaders } from '../auth/auth'

const API_URL = 'https://smart-queue-predictor.onrender.com'

interface Department {
  id: number
  name: string
  description: string | null
  is_active: boolean
}

function Departments() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  async function loadDepartments() {
    try {
      setLoading(true)

      const response = await fetch(`${API_URL}/api/departments/`)

      if (!response.ok) {
        throw new Error('Unable to load departments')
      }

      const data = await response.json()
      setDepartments(data)
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Something went wrong'
      )
    } finally {
      setLoading(false)
    }
  }

  async function addDepartment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage('')

    try {
      const response = await fetch(`${API_URL}/api/departments/`, {
        method: 'POST',
        headers: {
          ...authHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, description })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to add department')
      }

      setName('')
      setDescription('')
      setMessage('Department added successfully!')
      await loadDepartments()
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Something went wrong'
      )
    }
  }

  useEffect(() => {
    let cancelled = false

    async function fetchInitialDepartments() {
      try {
        const response = await fetch(`${API_URL}/api/departments/`)

        if (!response.ok) {
          throw new Error('Unable to load departments')
        }

        const data = await response.json()

        if (!cancelled) {
          setDepartments(data)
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

    void fetchInitialDepartments()

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="department-page">
      <h1>Department Management</h1>
      <p>View and manage your departments.</p>

      <form className="department-form" onSubmit={addDepartment}>
        <h2>Add New Department</h2>

        <input
          type="text"
          placeholder="Department name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <textarea
          placeholder="Department description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <button type="submit">Add Department</button>
      </form>

      {message && <p className="department-message">{message}</p>}

      <section className="department-list">
        <h2>All Departments</h2>

        {loading ? (
          <p>Loading departments...</p>
        ) : departments.length === 0 ? (
          <p>No departments found.</p>
        ) : (
          departments.map((department) => (
            <div className="department-card" key={department.id}>
              <div>
                <h3>{department.name}</h3>
                <p>{department.description || 'No description provided'}</p>
              </div>

              <span
                className={
                  department.is_active ? 'status-active' : 'status-inactive'
                }
              >
                {department.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
          ))
        )}
      </section>
    </div>
  )
}

export default Departments
