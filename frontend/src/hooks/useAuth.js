import { useApp } from "../context/AppContext"
import authService from "../services/authService"

export default function useAuth() {
  const { user, token, setUser, setToken } = useApp()

  const logout = () => {
    setUser(null)
    setToken(null)
    authService.clearSession()
  }

  return {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    setUser,
    setToken,
    logout,
  }
}
