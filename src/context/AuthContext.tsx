
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import axios from 'axios'

type User = {
  _id?: string
  id?: string
  name: string
  email: string
  role: 'customer' | 'admin'
}

type AuthContextType = {
  user: User | null
  loading: boolean
  login: (token: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchUser = async (token: string) => {
    const response = await axios.get('/api/auth/me', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    const userData = response.data.user || response.data
    setUser(userData)
  }

  useEffect(() => {
    const token = localStorage.getItem('shopsphere_token')

    if (!token) {
      setLoading(false)
      return
    }

    fetchUser(token)
      .catch(() => {
        localStorage.removeItem('shopsphere_token')
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const login = async (token: string) => {
    localStorage.setItem('shopsphere_token', token)

    try {
      await fetchUser(token)
    } catch (error) {
      localStorage.removeItem('shopsphere_token')
      setUser(null)
      throw error
    }
  }

  const logout = () => {
    localStorage.removeItem('shopsphere_token')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
