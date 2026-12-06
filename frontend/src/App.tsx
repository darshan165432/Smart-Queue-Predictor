
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation
} from 'react-router-dom'

import './App.css'

// Load pages only when the user visits them
const Departments = lazy(() => import('./pages/Departments'))
const Counters = lazy(() => import('./pages/Counters'))
const Tokens = lazy(() => import('./pages/Tokens'))
const QueueManagement = lazy(() => import('./pages/QueueManagement'))
const Reports = lazy(() => import('./pages/Reports'))

const API_URL = 'http://127.0.0.1:8000'

interface Department {
  id: number
  name: string
}

interface Counter {
  id: number
  name: string
  is_active: boolean
}

interface QueueSummary {
  waiting: number
  serving: number
  completed: number
  total: number
}

function Dashboard() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [counters, setCounters] = useState<Counter[]>([])
  const [waiting, setWaiting] = useState(0)
  const [completed, setCompleted] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const loadDashboard = useCallback(async () => {
    await Promise.resolve()

    try {
      setLoading(true)
      setError('')

      const [departmentResponse, counterResponse] =
        await Promise.all([
          fetch(`${API_URL}/api/departments/`),
          fetch(`${API_URL}/api/counters/`)
        ])

      if (!departmentResponse.ok || !counterResponse.ok) {
        throw new Error('Could not fetch department or counter data')
      }

      const departmentData: Department[] =
        await departmentResponse.json()

      const counterData: Counter[] =
        await counterResponse.json()

      // Update department and counter data immediately
      setDepartments(departmentData)
      setCounters(counterData)

      // Fetch queue summaries independently
      const summaries = await Promise.all(
        departmentData.map(async (department) => {
          try {
            const response = await fetch(
              `${API_URL}/api/queue/summary/${department.id}`
            )

            if (!response.ok) {
              return null
            }

            return await response.json() as QueueSummary
          } catch {
            return null
          }
        })
      )

      // Use only successfully loaded summaries
      const validSummaries = summaries.filter(
        (item): item is QueueSummary => item !== null
      )

      setWaiting(
        validSummaries.reduce((sum, item) => sum + item.waiting, 0)
      )

      setCompleted(
        validSummaries.reduce((sum, item) => sum + item.completed, 0)
      )

      setLastUpdated(new Date())
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDashboard()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [loadDashboard])

  return (
    <>
      <header className="topbar">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome to Smart Queue Predictor</p>

          <p className="last-updated">
            Last updated: {lastUpdated
              ? lastUpdated.toLocaleTimeString()
              : 'Not yet updated'}
          </p>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="refresh-button"
            onClick={() => void loadDashboard()}
            disabled={loading}
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>

          <span className="admin">Admin</span>
        </div>
      </header>

      {loading && <p>Loading dashboard data...</p>}

      {error && <p style={{ color: 'red' }}>{error}</p>}

      {!loading && (
        <>
          <section className="stats">
            <div className="stat-card">
              <p>Total Departments</p>
              <h2>{departments.length}</h2>
            </div>

            <div className="stat-card">
              <p>Active Counters</p>
              <h2>{counters.filter(c => c.is_active).length}</h2>
            </div>

            <div className="stat-card">
              <p>Waiting Customers</p>
              <h2>{waiting}</h2>
            </div>

            <div className="stat-card">
              <p>Completed Tokens</p>
              <h2>{completed}</h2>
            </div>
          </section>

          <section className="welcome-card">
            <h2>Smart Queue Management System</h2>
            <p>
              Manage departments, counters and customer tokens.
              Predict waiting times using Machine Learning.
            </p>
          </section>
        </>
      )}
    </>
  )
}

function AppLayout() {
  const location = useLocation()

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <h2>SmartQueue</h2>

        <nav>
          <Link className={location.pathname === '/' ? 'active' : ''} to="/">
            Dashboard
          </Link>

          <Link className={location.pathname === '/departments' ? 'active' : ''} to="/departments">
            Departments
          </Link>

          <Link className={location.pathname === '/counters' ? 'active' : ''} to="/counters">
            Counters
          </Link>

          <Link className={location.pathname === '/tokens' ? 'active' : ''} to="/tokens">
            Tokens
          </Link>

          <Link className={location.pathname === '/queue' ? 'active' : ''} to="/queue">
            Queue Management
          </Link>

          <Link className={location.pathname === '/reports' ? 'active' : ''} to="/reports">
            Reports
          </Link>
        </nav>
      </aside>

      <main className="main-content">
        <Suspense fallback={<p>Loading page...</p>}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/departments" element={<Departments />} />
            <Route path="/counters" element={<Counters />} />
            <Route path="/tokens" element={<Tokens />} />
            <Route path="/queue" element={<QueueManagement />} />
            <Route path="/reports" element={<Reports />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  )
}

export default App
