import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import axios from 'axios'
import { apiBaseUrl } from '../environments/environments'

export interface AuthUser {
  id: string
  name: string
  email: string
  phone: string | null
}

interface AuthSession {
  token: string
  user: AuthUser
}

export interface SignupInput {
  name: string
  number: string
  email: string
  password: string
}

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (input: SignupInput) => Promise<void>
  logout: () => Promise<void>
}

const STORAGE_KEY = 'auth'
const AuthContext = createContext<AuthContextValue | null>(null)

const post = async <T,>(path: string, body: unknown): Promise<T> => {
  try {
    const { data } = await axios.post<T>(`${apiBaseUrl}${path}`, body)
    return data
  } catch (error) {
    const message = axios.isAxiosError(error)
      ? (error.response?.data as { message?: string } | undefined)?.message ??
        error.message
      : 'Something went wrong'

    throw new Error(message)
  }
}

const readSession = (): AuthSession | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as AuthSession) : null
  } catch {
    return null
  }
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<AuthSession | null>(readSession)

  const saveSession = (next: AuthSession) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    setSession(next)
  }

  const login = async (email: string, password: string) => {
    const data = await post<AuthSession>('/api/v1/srop-login', {
      email,
      password,
    })
    saveSession(data)
  }

  const signup = async (input: SignupInput) => {
    const data = await post<AuthSession>('/api/v1/srop-signup', input)
    saveSession(data)
  }

  const logout = async () => {
    try {
      if (session?.token) {
        await axios.post(
          `${apiBaseUrl}/api/v1/logout`,
          {},
          { headers: { Authorization: `Bearer ${session.token}` } }
        )
      }
    } catch {
      // logout is best-effort; local session is cleared regardless
    }

    localStorage.removeItem(STORAGE_KEY)
    sessionStorage.removeItem('organizationId')
    setSession(null)
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isAuthenticated: Boolean(session?.token),
      login,
      signup,
      logout,
    }),
    [session]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
