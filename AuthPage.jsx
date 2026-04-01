import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import { authAPI } from '../services/api'
import { storage } from '../utils/helpers'
import AuthBox from '../components/AuthBox'

export default function AuthPage() {
  const { setUser, setToken, toast } = useApp()
  const [mode, setMode] = useState('login') // 'login' or 'register'

  const handleLoginSubmit = async (credentials) => {
    try {
      const response = await authAPI.login(credentials.username, credentials.password)
      setToken(response.access)
      storage.set('token', response.access)

      // Get user info
      const userInfo = await authAPI.getMe()
      setUser({
        id: userInfo.id,
        name: `${userInfo.first_name || ''} ${userInfo.last_name || ''}`.trim(),
        email: userInfo.email,
        role: userInfo.role,
      })

      toast('Welcome back!', 'ok')
    } catch (error) {
      toast(error.message || 'Login failed', 'err')
    }
  }

  const handleRegisterSubmit = async (formData) => {
    try {
      const response = await authAPI.register(formData)
      toast('Account created! You can now sign in', 'ok')
      setMode('login')
    } catch (error) {
      toast(error.message || 'Registration failed', 'err')
    }
  }

  return (
    <div id="pg-auth" style={{ display: 'flex' }}>
      <div className="auth-left">
        <div className="auth-brand">
          <div className="auth-logo">⚕️</div>
          <div className="brand-name">
            Nexa<span>Care</span>
          </div>
        </div>

        <div className="auth-hero">
          <h1>
            Smart Hospital <em>Management</em>
          </h1>
          <p>
            Streamlined patient care, appointments, records, and billing in one
            integrated platform. Built for modern healthcare facilities.
          </p>
          <div className="auth-metrics">
            <div className="auth-metric">
              <div className="auth-metric-val">1,284</div>
              <div className="auth-metric-lbl">Patients Managed</div>
            </div>
            <div className="auth-metric">
              <div className="auth-metric-val">2,840</div>
              <div className="auth-metric-lbl">Appointments</div>
            </div>
          </div>
        </div>

        <div
          style={{
            fontSize: '0.72rem',
            color: 'var(--text-3)',
            fontFamily: 'var(--font-mono)',
          }}
        >
          Django backend API connected. Local mode fallback available.
        </div>
      </div>

      <div className="auth-right">
        <AuthBox
          mode={mode}
          onModeChange={setMode}
          onLoginSubmit={handleLoginSubmit}
          onRegisterSubmit={handleRegisterSubmit}
        />
      </div>
    </div>
  )
}
