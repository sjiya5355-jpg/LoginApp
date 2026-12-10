import { createContext, useContext } from 'react'
import { useSelector } from 'react-redux'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const user = useSelector((state) => state.auth.user)
  const token = useSelector((state) => state.auth.token)

  const value = {
    user,
    token,
    role: user?.role,
    isLoggedIn: Boolean(token),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// custom hook
export function useAuth() {
  return useContext(AuthContext)
}