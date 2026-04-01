import React, { useState } from 'react'
import { validateEmail, validatePhone, getPasswordStrength } from '../utils/helpers'

export default function AuthBox({
  mode = 'login',
  onModeChange,
  onLoginSubmit,
  onRegisterSubmit,
}) {
  const [loginData, setLoginData] = useState({ username: '', password: '' })
  const [registerData, setRegisterData] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    password: '',
    password2: '',
    phone: '',
    role: 'Patient',
  })
  const [pwStrength, setPwStrength] = useState(0)

  const handleLoginChange = (e) => {
    const { name, value } = e.target
    setLoginData(prev => ({ ...prev, [name]: value }))
  }

  const handleLoginSubmit = (e) => {
    e.preventDefault()
    if (!loginData.username || !loginData.password) {
      alert('Fill in all fields')
      return
    }
    onLoginSubmit(loginData)
  }

  const handleRegisterChange = (e) => {
    const { name, value } = e.target
    setRegisterData(prev => ({ ...prev, [name]: value }))

    if (name === 'password') {
      setPwStrength(getPasswordStrength(value))
    }
  }

  const handleRegisterSubmit = (e) => {
    e.preventDefault()

    // Validation
    if (
      !registerData.first_name ||
      !registerData.last_name ||
      !registerData.email ||
      !registerData.password
    ) {
      alert('Fill in all required fields')
      return
    }

    if (!validateEmail(registerData.email)) {
      alert('Invalid email')
      return
    }

    if (registerData.password.length < 8) {
      alert('Password must be at least 8 characters')
      return
    }

    if (registerData.password !== registerData.password2) {
      alert('Passwords do not match')
      return
    }

    onRegisterSubmit({
      username: registerData.username || registerData.email,
      email: registerData.email,
      first_name: registerData.first_name,
      last_name: registerData.last_name,
      password: registerData.password,
      role: registerData.role,
    })
  }

  return (
    <div className="auth-box">
      {mode === 'login' ? (
        <>
          <h2>Sign In</h2>
          <p className="auth-sub">Access your NexaCare account</p>

          <form onSubmit={handleLoginSubmit}>
            <div className="fld">
              <label>Email or Staff ID</label>
              <input
                type="text"
                name="username"
                className="inp"
                placeholder="user@hospital.ke"
                value={loginData.username}
                onChange={handleLoginChange}
              />
            </div>

            <div className="fld">
              <label>Password</label>
              <input
                type="password"
                name="password"
                className="inp"
                placeholder="••••••••"
                value={loginData.password}
                onChange={handleLoginChange}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full">
              Sign In →
            </button>
          </form>

          <div className="a-link">
            Don't have an account?{' '}
            <a onClick={() => onModeChange('register')}>Create one</a>
          </div>
        </>
      ) : (
        <>
          <h2>Create Account</h2>
          <p className="auth-sub">Join NexaCare</p>

          <form onSubmit={handleRegisterSubmit}>
            <div className="fld-row">
              <div className="fld">
                <label>First Name</label>
                <input
                  type="text"
                  name="first_name"
                  className="inp"
                  placeholder="John"
                  value={registerData.first_name}
                  onChange={handleRegisterChange}
                />
              </div>
              <div className="fld">
                <label>Last Name</label>
                <input
                  type="text"
                  name="last_name"
                  className="inp"
                  placeholder="Doe"
                  value={registerData.last_name}
                  onChange={handleRegisterChange}
                />
              </div>
            </div>

            <div className="fld">
              <label>Email</label>
              <input
                type="email"
                name="email"
                className="inp"
                placeholder="user@hospital.ke"
                value={registerData.email}
                onChange={handleRegisterChange}
              />
            </div>

            <div className="fld">
              <label>Role</label>
              <select
                name="role"
                className="inp"
                value={registerData.role}
                onChange={handleRegisterChange}
              >
                <option value="Patient">Patient</option>
                <option value="Doctor">Doctor</option>
                <option value="Nurse">Nurse</option>
                <option value="Lab Technician">Lab Technician</option>
                <option value="Pharmacist">Pharmacist</option>
                <option value="Health Records Officer">
                  Health Records Officer
                </option>
                <option value="Finance Officer">Finance Officer</option>
                <option value="Administrator">Administrator</option>
              </select>
            </div>

            <div className="fld">
              <label>Password</label>
              <input
                type="password"
                name="password"
                className="inp"
                placeholder="Min 8 characters"
                value={registerData.password}
                onChange={handleRegisterChange}
              />
              <div className="pw-bar-wrap">
                <div
                  id="pwbar"
                  style={{
                    width: `${pwStrength}%`,
                    background:
                      pwStrength < 50
                        ? 'var(--red)'
                        : pwStrength < 75
                          ? 'var(--amber)'
                          : 'var(--green)',
                  }}
                />
              </div>
            </div>

            <div className="fld">
              <label>Confirm Password</label>
              <input
                type="password"
                name="password2"
                className="inp"
                placeholder="Repeat password"
                value={registerData.password2}
                onChange={handleRegisterChange}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full">
              Create Account
            </button>
          </form>

          <div className="a-link">
            Already have an account?{' '}
            <a onClick={() => onModeChange('login')}>Sign in</a>
          </div>
        </>
      )}
    </div>
  )
}
