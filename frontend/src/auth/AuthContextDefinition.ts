
import { createContext } from 'react'
import type { User } from './auth'

export interface AuthContextType {
  user: User | null
  loading: boolean
  setUser: (user: User | null) => void
  logoutUser: () => void
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
)
