
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useState
} from 'react'

import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
  Navigate
} from 'react-router-dom'

import './App.css'

import Welcome from './pages/Welcome'
import Register from './pages/Register'
import Login from './pages/Login'
import CustomerLogin from './pages/CustomerLogin'
import CustomerPortal from './pages/CustomerPortal'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'

import { AuthProvider } from './auth/AuthContext'
import { useAuth } from './auth/useAuth'
import ProtectedRoute from './auth/ProtectedRoute'
import { API_URL, WS_URL } from './config'

const Departments = lazy(() => import('./pages/Departments'))
const Counters = lazy(() => import('./pages/Counters'))
const Tokens = lazy(() => import('./pages/Tokens'))
const QueueManagement = lazy(() => import('./pages/QueueManagement'))
const Reports = lazy(() => import('./pages/Reports'))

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

interface QueueWebSocketMessage {
  event?: string
}

function Dashboard() {
  const { user, logoutUser } = useAuth()

  const [departments, setDepartments] = useState<Department[]>([])
  const [counters, setCounters] = useState<Counter[]>([])
  const [waiting, setWaiting] = useState(0)
  const [completed, setCompleted] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [connectionStatus, setConnectionStatus] = useState('Connecting')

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

      setDepartments(departmentData)
      setCounters(counterData)

      const summaries = await Promise.all(
        departmentData.map(async department => {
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

  // Dashboard live WebSocket connection
  useEffect(() => {
    let active = true
    let reconnectTimer: number | undefined
    let websocket: WebSocket | null = null

    const connect = () => {
      if (!active) return

      const connection = new WebSocket(WS_URL)
      websocket = connection

      connection.onopen = () => {
        if (active) {
          setConnectionStatus('Connected')
        }
      }

      connection.onmessage = event => {
        if (!active) return

        try {
          const data = JSON.parse(
            event.data
          ) as QueueWebSocketMessage

          if (
            data.event === 'token_called' ||
            data.event === 'token_completed'
          ) {
            void loadDashboard()
          }
        } catch {
          console.error('Invalid WebSocket message received')
        }
      }

      connection.onerror = () => {
        if (active) {
          setConnectionStatus('Reconnecting')
        }
      }

      connection.onclose = () => {
        if (!active) return

        setConnectionStatus('Reconnecting')

        reconnectTimer = window.setTimeout(() => {
          reconnectTimer = undefined
          connect()
        }, 3000)
      }
    }

    connect()

    return () => {
      active = false

      if (reconnectTimer !== undefined) {
        window.clearTimeout(reconnectTimer)
      }

      websocket?.close()
    }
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

          <p className="last-updated">
            Live updates: {connectionStatus}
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

          <span className="admin">
            {user?.full_name} ({user?.role})
          </span>

          <button
            type="button"
            className="refresh-button"
            onClick={logoutUser}
          >
            Logout
          </button>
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
  const { user, logoutUser } = useAuth()

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <h2>SmartQueue</h2>

        <p>{user?.full_name}</p>
        <p>{user?.role}</p>

        <nav>
          <Link
            className={location.pathname === '/' ? 'active' : ''}
            to="/"
          >
            Dashboard
          </Link>

          <Link
            className={location.pathname === '/departments' ? 'active' : ''}
            to="/departments"
          >
            Departments
          </Link>

          <Link
            className={location.pathname === '/counters' ? 'active' : ''}
            to="/counters"
          >
            Counters
          </Link>

          <Link
            className={location.pathname === '/tokens' ? 'active' : ''}
            to="/tokens"
          >
            Tokens
          </Link>

          <Link
            className={location.pathname === '/queue' ? 'active' : ''}
            to="/queue"
          >
            Queue Management
          </Link>

          <Link
            className={location.pathname === '/reports' ? 'active' : ''}
            to="/reports"
          >
            Reports
          </Link>

          <button
            type="button"
            onClick={logoutUser}
          >
            Logout
          </button>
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
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  )
}

function AppRoutes() {
  const { user, loading } = useAuth()

  if (loading) {
    return <div>Checking your login...</div>
  }

  return (
    <Routes>
      {/* Common welcome page */}
      <Route
        path="/"
        element={
          user
            ? user.role === 'customer'
              ? <Navigate to="/customer" replace />
              : <AppLayout />
            : <Welcome />
        }
      />

      {/* Registration is always accessible */}
      <Route
        path="/register"
        element={<Register />}
      />

      {/* Customer login is always accessible */}
      <Route
        path="/customer-login"
        element={<CustomerLogin />}
      />

      {/* Forgot password is always accessible */}
      <Route
        path="/forgot-password"
        element={<ForgotPassword />}
      />

      {/* Reset password is always accessible */}
      <Route
        path="/reset-password"
        element={<ResetPassword />}
      />

      {/* Admin and staff login */}
      <Route
        path="/login"
        element={
          user
            ? user.role === 'customer'
              ? <Navigate to="/customer" replace />
              : <Navigate to="/" replace />
            : <Login />
        }
      />

      {/* Customer portal */}
      <Route
        path="/customer/*"
        element={
          user?.role === 'customer'
            ? <CustomerPortal />
            : <Navigate to="/customer-login" replace />
        }
      />

      {/* Protected admin and staff pages */}
      <Route
        path="/*"
        element={
          user && user.role !== 'customer'
            ? <ProtectedRoute />
            : <Navigate to="/" replace />
        }
      >
        <Route path="*" element={<AppLayout />} />
      </Route>
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
