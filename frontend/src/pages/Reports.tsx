import { useEffect, useState } from 'react'

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts'

const API_URL = 'https://smart-queue-predictor.onrender.com'

const COLORS = ['#f59e0b', '#3b82f6', '#16a34a']

interface Department {
  id: number
  name: string
}

interface QueueSummary {
  waiting: number
  serving: number
  completed: number
  total: number
}

interface DepartmentPerformance {
  name: string
  total: number
  waiting: number
  serving: number
  completed: number
}

interface Prediction {
  department_id: number
  department_name: string
  waiting_customers: number
  active_counters: number
  average_service_time_minutes: number
  predicted_wait_minutes: number
  prediction_method: string
}

function Reports() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [selectedDepartment, setSelectedDepartment] = useState('')

  const [summary, setSummary] = useState<QueueSummary>({
    waiting: 0,
    serving: 0,
    completed: 0,
    total: 0
  })

  const [departmentPerformance, setDepartmentPerformance] =
    useState<DepartmentPerformance[]>([])

  const [prediction, setPrediction] = useState<Prediction | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Load departments
  useEffect(() => {
    const loadDepartments = async () => {
      try {
        const response = await fetch(`${API_URL}/api/departments/`)

        if (!response.ok) {
          throw new Error('Unable to load departments')
        }

        const data: Department[] = await response.json()

        setDepartments(data)

        if (data.length > 0) {
          setSelectedDepartment(String(data[0].id))
        }
      } catch {
        setError('Could not load departments. Check your backend.')
      }
    }

    loadDepartments()
  }, [])

  // Load selected department summary and ML prediction
  useEffect(() => {
    if (!selectedDepartment) return

    const loadReports = async () => {
      setLoading(true)
      setError('')

      try {
        const [summaryResponse, predictionResponse] = await Promise.all([
          fetch(`${API_URL}/api/queue/summary/${selectedDepartment}`),
          fetch(`${API_URL}/api/queue/predict-wait/${selectedDepartment}`)
        ])

        if (!summaryResponse.ok || !predictionResponse.ok) {
          throw new Error('Unable to load report data')
        }

        const summaryData = await summaryResponse.json()
        const predictionData = await predictionResponse.json()

        setSummary({
          waiting: summaryData.waiting,
          serving: summaryData.serving,
          completed: summaryData.completed,
          total: summaryData.total_tokens
        })

        setPrediction(predictionData)
      } catch {
        setError('Could not load reports or predictions. Check the backend.')
      } finally {
        setLoading(false)
      }
    }

    loadReports()
  }, [selectedDepartment])

  // Load performance data for every department
  useEffect(() => {
    if (departments.length === 0) return

    const loadDepartmentPerformance = async () => {
      try {
        const results = await Promise.all(
          departments.map(async department => {
            const response = await fetch(
              `${API_URL}/api/queue/summary/${department.id}`
            )

            if (!response.ok) {
              throw new Error('Unable to load department performance')
            }

            const data = await response.json()

            return {
              name: department.name,
              total: data.total_tokens,
              waiting: data.waiting,
              serving: data.serving,
              completed: data.completed
            }
          })
        )

        setDepartmentPerformance(results)
      } catch {
        setError('Could not load department performance data.')
      }
    }

    loadDepartmentPerformance()
  }, [departments])

  const pieData = [
    { name: 'Waiting', value: summary.waiting },
    { name: 'Serving', value: summary.serving },
    { name: 'Completed', value: summary.completed }
  ]

  return (
    <div className="reports-page">
      <h1>Reports & Analytics</h1>
      <p>Monitor queue performance and machine learning predictions.</p>

      <div className="reports-filter">
        <label>Select Department</label>
        <select
          value={selectedDepartment}
          onChange={event => setSelectedDepartment(event.target.value)}
        >
          {departments.map(department => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="reports-error">{error}</p>}

      {loading ? (
        <p>Loading reports...</p>
      ) : (
        <>
          <div className="reports-stats">
            <div className="report-card">
              <h2>{summary.total}</h2>
              <p>Total Tokens</p>
            </div>

            <div className="report-card">
              <h2>{summary.waiting}</h2>
              <p>Waiting Customers</p>
            </div>

            <div className="report-card">
              <h2>{summary.serving}</h2>
              <p>Currently Serving</p>
            </div>

            <div className="report-card">
              <h2>{summary.completed}</h2>
              <p>Completed Customers</p>
            </div>
          </div>

          <div className="analytics-grid">
            <div className="chart-card">
              <h2>Queue Status Distribution</h2>
              <p>Token status for the selected department</p>

              {summary.total === 0 ? (
                <p className="chart-empty">No queue data available yet.</p>
              ) : (
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData.filter(item => item.value > 0)}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label
                      >
                        {pieData
                          .filter(item => item.value > 0)
                          .map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={COLORS[index]}
                            />
                          ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="chart-card">
              <h2>Department Performance</h2>
              <p>Compare queue activity across departments</p>

              {departmentPerformance.length === 0 ? (
                <p className="chart-empty">No department data available.</p>
              ) : (
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={departmentPerformance}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Legend />
                      <Bar
                        dataKey="waiting"
                        name="Waiting"
                        fill="#f59e0b"
                      />
                      <Bar
                        dataKey="serving"
                        name="Serving"
                        fill="#3b82f6"
                      />
                      <Bar
                        dataKey="completed"
                        name="Completed"
                        fill="#16a34a"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          <div className="prediction-card">
            <h2>ML Wait-Time Prediction</h2>

            {prediction ? (
              <>
                <h3>{prediction.predicted_wait_minutes} minutes</h3>
                <p>
                  Predicted waiting time for {prediction.department_name}
                </p>

                <div className="prediction-details">
                  <p>Waiting Customers: {prediction.waiting_customers}</p>
                  <p>Active Counters: {prediction.active_counters}</p>
                  <p>
                    Average Service Time:{' '}
                    {prediction.average_service_time_minutes} minutes
                  </p>
                  <p>Method: {prediction.prediction_method}</p>
                </div>
              </>
            ) : (
              <p>Prediction is not available.</p>
            )}
          </div>

          <div className="department-report">
            <h2>Selected Department Details</h2>
            <p>
              Department:{' '}
              {departments.find(
                department => String(department.id) === selectedDepartment
              )?.name}
            </p>
            <p>Total Tokens: {summary.total}</p>
            <p>Waiting: {summary.waiting}</p>
            <p>Serving: {summary.serving}</p>
            <p>Completed: {summary.completed}</p>
          </div>
        </>
      )}
    </div>
  )
}

export default Reports