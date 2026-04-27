import React, { useEffect } from "react"

import { AppProvider, useApp } from "./context/AppContext"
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
    <AppProvider>
      <AppContent />
    </AppProvider>
  )
}
