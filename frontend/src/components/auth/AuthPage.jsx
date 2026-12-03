import React, { useState } from "react"

import { useApp } from "../../context/AppContext"
import authService from "../../services/authService"
import AuthBox from "./AuthBox"
import Icon from "../common/Icon"
import ThemeToggle from "../common/ThemeToggle"

export default function AuthPage() {
  const { setUser, setToken, toast } = useApp()
  const [mode, setMode] = useState('login') // 'login' or 'register'

  const handleLoginSubmit = async (credentials) => {
    try {
      const response = await authService.login(credentials.username, credentials.password)
      setToken(response.access)

      // Get user info
      const userInfo = await authService.getMe()
      setUser({
        id: userInfo.id,
        name: `${userInfo.first_name || ''} ${userInfo.last_name || ''}`.trim() || userInfo.username,
        email: userInfo.email,
        role: userInfo.role,
        facility_level: userInfo.facility_level || userInfo.facilityLevel,
        facility: userInfo.facility,
        hospital_name: userInfo.hospital_name || userInfo.hospitalName,
        staff_id: userInfo.staff_id || userInfo.staffId,
      })

      toast('Welcome back!', 'ok')
    } catch (error) {
      toast(error.message || 'Login failed', 'err')
    }
  }

  const [registerKey, setRegisterKey] = useState(0)

  const handleRegisterSubmit = async (formData) => {
    if (formData.step === 'requestOTP') {
      try {
        await authService.sendOTP(formData.phone)
        toast('OTP sent to ' + formData.phone, 'ok')
      } catch (error) {
        toast(error.message || 'Failed to send OTP', 'err')
      }
      return
    }

    try {
      await authService.completeRegistration(formData, formData.otp_verified)
      toast('Account created! You can now sign in', 'ok')
      setMode('login')
      setRegisterKey(prev => prev + 1)
    } catch (error) {
      toast(error.message || 'Registration failed', 'err')
    }
  }

  const handleModeChange = (newMode) => {
    setMode(newMode)
    if (newMode === 'register') {
      setRegisterKey(prev => prev + 1)
    }
  }

  const handleForgotSubmit = async (identifier, method, newPassword) => {
    try {
      if (method === 'reset' && newPassword) {
        toast('Password reset successful! Please login with new password', 'ok')
      } else {
        await authService.forgotPassword(identifier)
        toast('OTP sent for password reset', 'ok')
      }
    } catch (error) {
      toast(error.message || 'Failed to process request', 'err')
    }
  }

  return (
    <div id="pg-auth" className="auth-page">
      <div className="auth-theme-toggle"><ThemeToggle /></div>
      <div className="auth-left">
        <div className="auth-brand">
          <div className="auth-logo"><Icon name="cross" size={21} /></div>
          <div className="auth-brand-copy">
            <div className="brand-name">
              Nexa<span>Care</span>
            </div>
            <span className="auth-brand-tagline">Interoperable Hospital &amp; Referral Management</span>
          </div>
        </div>

        <div className="auth-hero">
          <h1>
            Connected care across <em>every level</em>
          </h1>
          <p>
            Interoperable Hospital &amp; Referral Management for multi-level facilities,
            coordinating referrals, records, diagnostics, and billing for seamless patient care.
          </p>
          <div className="auth-metrics">
            <div className="auth-metric">
              <span className="auth-metric-icon tone-blue"><Icon name="users" size={20} /></span>
              <div className="auth-metric-val">1,284</div>
              <div className="auth-metric-lbl">Patients Managed</div>
            </div>
            <div className="auth-metric">
              <span className="auth-metric-icon tone-green"><Icon name="calendar" size={20} /></span>
              <div className="auth-metric-val">2,840</div>
              <div className="auth-metric-lbl">Appointments</div>
            </div>
          </div>
        </div>

        <div className="auth-page-note">
          <Icon name="shield" size={20} />
          Django backend API connected. Local mode fallback available.
        </div>
      </div>

      <div className="auth-right">
        <AuthBox
          key={registerKey}
          mode={mode}
          onModeChange={handleModeChange}
          onLoginSubmit={handleLoginSubmit}
          onRegisterSubmit={handleRegisterSubmit}
          onForgotSubmit={handleForgotSubmit}
        />
      </div>
    </div>
  )
}
