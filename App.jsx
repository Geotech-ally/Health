import React, { useEffect } from 'react'
import { AppProvider } from './context/AppContext'
import { useApp } from './context/AppContext'
import AuthPage from './pages/AuthPage'
import AppPage from './pages/AppPage'
import Toast from './components/Toast'

function AppContent() {
  const { user, toasts } = useApp()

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
