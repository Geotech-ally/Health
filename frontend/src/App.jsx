import React, { useEffect } from "react"

import { AppProvider, useApp } from "./context/AppContext"
import { ThemeProvider } from "./context/ThemeContext"
import AuthPage from "./components/auth/AuthPage"
import Toast from "./components/common/Toast"
import AppPage from "./pages/AppPage"
import authService from "./services/authService"

function AppContent() {
  const { user, token, setUser, setToken, toasts } = useApp()

  useEffect(() => {
    let mounted = true

    if (!token || user) {
      return undefined
    }

    authService
      .getMe()
      .then((userInfo) => {
        if (!mounted) return
        setUser({
          id: userInfo.id,
          name: `${userInfo.first_name || ""} ${userInfo.last_name || ""}`.trim() || userInfo.username,
          email: userInfo.email,
          role: userInfo.role,
          facility_level: userInfo.facility_level || userInfo.facilityLevel,
          facility: userInfo.facility,
          hospital_name: userInfo.hospital_name || userInfo.hospitalName,
          staff_id: userInfo.staff_id || userInfo.staffId,
        })
      })
      .catch(() => {
        if (!mounted) return
        setToken(null)
      })

    return () => {
      mounted = false
    }
  }, [token, user, setToken, setUser])

  return (
    <>
      {!user ? <AuthPage /> : <AppPage />}
      <Toast notifications={toasts} />
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ThemeProvider>
  )
}
