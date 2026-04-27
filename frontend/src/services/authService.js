import { authAPI } from "./api"

export const authService = {
  login: authAPI.login,
  refresh: authAPI.refresh,
  getMe: authAPI.getMe,
  register: (data) => authAPI.completeRegistration(data, false),
  changePassword: authAPI.changePassword,
  forgotPassword: authAPI.forgotPassword,
  sendOTP: authAPI.sendOTP,
  verifyOTP: authAPI.verifyOTP,
  completeRegistration: (data, otpVerified) => authAPI.completeRegistration(data, otpVerified),
  clearSession() {
    localStorage.removeItem("token")
  },
}

export default authService
