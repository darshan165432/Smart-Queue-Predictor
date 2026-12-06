
import {
  useEffect,
  useState,
  type ReactNode
} from 'react'

import {
  getToken,
  logout as clearAuth,
  authHeaders,
  type User
} from './auth'

import { AuthContext } from './AuthContextDefinition'

const API_URL = 'https://smart-queue-predictor.onrender.com'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function verifySession() {
      if (!getToken()) {
        setLoading(false)
        return
      }

      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: authHeaders()
        })

        if (!response.ok) {
          clearAuth()

          if (!cancelled) {
            setUser(null)
          }

          return
        }

        const currentUser: User = await response.json()

        if (!cancelled) {
          if (
            currentUser.role === 'admin' ||
            currentUser.role === 'staff'
          ) {
            setUser(currentUser)
          } else {
            clearAuth()
            setUser(null)
          }
        }
      } catch {
        if (!cancelled) {
          setUser(null)
          clearAuth()
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void verifySession()

    return () => {
      cancelled = true
    }
  }, [])

  const logoutUser = () => {
    clearAuth()
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, setUser, logoutUser }}
    >
      {children}
    </AuthContext.Provider>
  )
}
