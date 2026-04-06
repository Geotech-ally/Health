import { authAPI } from "./api"

export const authService = {
  login: authAPI.login,
  refresh: authAPI.refresh,
  getMe: authAPI.getMe,
  register: authAPI.register,
  changePassword: authAPI.changePassword,
  clearSession() {
    localStorage.removeItem("token")
  },
}

export default authService
