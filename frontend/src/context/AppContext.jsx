import React, { createContext, useContext, useState, useCallback } from 'react'

const AppContext = createContext()
const readStoredToken = () => {
  if (typeof window === 'undefined') return null
  const token = localStorage.getItem('token')
  return token ? token.replace(/^"|"$/g, '') : null
}

export const AppProvider = ({ children }) => {
  // Global app state - equivalent to the vanilla JS `S` object
  const initialToken = readStoredToken()

  const [state, setState] = useState({
    user: null,
    currentSection: 's-dashboard',
    regStep: 1,
    regData: {},
    token: initialToken,
    otpReg: null,
  })
  const [toasts, setToasts] = useState([])

  // State update helpers
  const setUser = useCallback((user) => {
    setState(prev => ({ ...prev, user, currentSection: 's-dashboard' }))
  }, [])

  const setCurrentSection = useCallback((section) => {
    setState(prev => ({ ...prev, currentSection: section }))
  }, [])

  const setToken = useCallback((token) => {
    setState(prev => ({ ...prev, token }))
    if (typeof window !== 'undefined') {
      if (token) {
        localStorage.setItem('token', token)
      } else {
        localStorage.removeItem('token')
      }
    }
  }, [])

  const setRegStep = useCallback((step) => {
    setState(prev => ({ ...prev, regStep: step }))
  }, [])

  const setRegData = useCallback((data) => {
    setState(prev => ({ ...prev, regData: { ...prev.regData, ...data } }))
  }, [])

  const setOtpReg = useCallback((otp) => {
    setState(prev => ({ ...prev, otpReg: otp }))
  }, [])

  const resetRegData = useCallback(() => {
    setState(prev => ({
      ...prev,
      regStep: 1,
      regData: {},
      otpReg: null,
    }))
  }, [])

  // Toast notification helper
  const toast = useCallback((message, type = 'inf') => {
    const id = Date.now()
    const newToast = { id, message, type }
    setToasts(prev => [...prev, newToast])

    // Auto-remove toast after 3 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 3000)
  }, [])

  const value = {
    // State
    state,
    user: state.user,
    currentSection: state.currentSection,
    regStep: state.regStep,
    regData: state.regData,
    token: state.token,
    otpReg: state.otpReg,
    toasts,

    // Setters
    setUser,
    setCurrentSection,
    setToken,
    setRegStep,
    setRegData,
    setOtpReg,
    resetRegData,
    toast,
  }

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  )
}

// Custom hook to use app context
export const useApp = () => {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within AppProvider')
  }
  return context
}
