import React, { useState } from 'react'

import { getPasswordStrength, validateEmail } from '../../utils/helpers'

export default function AuthBox({
  mode = 'login',
  onModeChange,
  onLoginSubmit,
  onRegisterSubmit,
  onForgotSubmit,
}) {
  const [loginData, setLoginData] = useState({ username: '', password: '' })
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotStep, setForgotStep] = useState(1)
  const [forgotOtp, setForgotOtp] = useState('')
  const [forgotNewPassword, setForgotNewPassword] = useState('')
  const [forgotNewPassword2, setForgotNewPassword2] = useState('')
  const [registerStep, setRegisterStep] = useState(1)
  const [registerData, setRegisterData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    password2: '',
    role: 'Patient',
    id_number: '',
    staff_id: '',
    phone: '',
    parent_phone: '',
    date_of_birth: '',
    hospital_level: '',
    hospital_name: '',
  })
  const [otpData, setOtpData] = useState({ phone: '', otp: '' })
  const [otpVerified, setOtpVerified] = useState(false)
  const [pwStrength, setPwStrength] = useState(0)
  const [patientAge, setPatientAge] = useState(null)

  const isPatient = registerData.role === 'Patient'
  const isStaff = !isPatient
  const isChild = patientAge !== null && patientAge < 18
  const isAdult = patientAge !== null && patientAge >= 18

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

  const calculateAge = (dob) => {
    if (!dob) return null
    const birthDate = new Date(dob)
    const today = new Date()
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    return age >= 0 ? age : null
  }

  const handleRegisterChange = (e) => {
    const { name, value } = e.target
    let newData = { ...registerData, [name]: value }

    if (name === 'date_of_birth') {
      const age = calculateAge(value)
      setPatientAge(age)
      if (age !== null && age < 18) {
        newData.phone = ''
      }
    }

    if (name === 'phone' && isPatient && value) {
      const cleanPhone = value.replace(/\D/g, '')
      if (cleanPhone.length >= 9) {
        newData.phone = '+254' + cleanPhone.slice(-9)
      } else {
        newData.phone = value
      }
    }

    if (name === 'parent_phone' && value) {
      const cleanPhone = value.replace(/\D/g, '')
      if (cleanPhone.length >= 9) {
        newData.parent_phone = '+254' + cleanPhone.slice(-9)
      } else {
        newData.parent_phone = value
      }
    }

    if (name === 'role') {
      newData.id_number = ''
      newData.staff_id = ''
      newData.phone = ''
      newData.parent_phone = ''
      newData.date_of_birth = ''
    }

    setRegisterData(newData)

    if (name === 'password') {
      setPwStrength(getPasswordStrength(value))
    }
  }

  const handlePhoneChange = (e) => {
    const value = e.target.value
    setOtpData(prev => ({ ...prev, phone: value }))
    if (value.replace(/\D/g, '').length >= 9) {
      setOtpData({ phone: '+254' + value.replace(/\D/g, '').slice(-9), otp: '' })
    }
  }

  const handleRegisterStep1 = (e) => {
    e.preventDefault()

    if (!registerData.first_name || !registerData.last_name) {
      alert('Fill in name fields')
      return
    }

    if (isStaff) {
      if (!registerData.email) {
        alert('Email is required for staff')
        return
      }
      if (!validateEmail(registerData.email)) {
        alert('Invalid email')
        return
      }
      if (!registerData.staff_id || !registerData.id_number) {
        alert('Enter both Staff ID and ID number')
        return
      }
      if (!registerData.hospital_level || !registerData.hospital_name) {
        alert('Enter hospital level and name')
        return
      }
    } else {
      if (registerData.email && !validateEmail(registerData.email)) {
        alert('Invalid email (optional for patients)')
        return
      }
      if (isAdult && (!registerData.id_number || registerData.id_number.length < 4)) {
        alert('Enter valid ID number (National ID, Passport, or Birth Certificate)')
        return
      }
      if (isChild && (!registerData.id_number || registerData.id_number.length < 4)) {
        alert('Enter valid Birth Certificate number')
        return
      }
    }

    setRegisterStep(2)
  }

  const handleSendOTP = async () => {
    if (isPatient && registerData.id_number) {
      const phone = registerData.id_number.replace(/\D/g, '')
      if (phone.length >= 9) {
        setOtpData(prev => ({ ...prev, phone: '+254' + phone.slice(-9) }))
      }
    }
    if (isStaff && registerData.phone) {
      setOtpData(prev => ({ ...prev, phone: registerData.phone }))
    }
    onRegisterSubmit({ step: 'sendOTP', phone: otpData.phone || registerData.phone })
  }

  const handleVerifyOTP = async () => {
    if (!otpData.otp || otpData.otp.length < 4) {
      alert('Enter valid OTP')
      return
    }
    setOtpVerified(true)
    setRegisterStep(3)
  }

  const handleRegisterSubmit = (e) => {
    e.preventDefault()

    if (!registerData.password || registerData.password.length < 8) {
      alert('Password must be at least 8 characters')
      return
    }

    if (registerData.password !== registerData.password2) {
      alert('Passwords do not match')
      return
    }

    let username = ''
    if (isPatient) {
      username = registerData.email || registerData.id_number
    } else {
      username = registerData.staff_id || registerData.id_number
    }

    const getPhoneForPatient = () => {
      if (isChild) {
        return registerData.parent_phone
      }
      return registerData.phone || '+254' + registerData.id_number.replace(/\D/g, '').slice(-9)
    }

    const payload = {
      username,
      email: registerData.email,
      first_name: registerData.first_name,
      last_name: registerData.last_name,
      password: registerData.password,
      role: registerData.role,
      id_number: registerData.id_number,
      phone: isPatient ? getPhoneForPatient() : registerData.phone,
      parent_phone: isChild ? registerData.parent_phone : null,
      date_of_birth: registerData.date_of_birth,
      age: patientAge,
      otp_verified: otpVerified,
    }

    if (isStaff) {
      payload.staff_id = registerData.staff_id
      payload.hospital_level = registerData.hospital_level
      payload.hospital_name = registerData.hospital_name
    }

    onRegisterSubmit(payload)
  }

  return (
    <div className="auth-box">
      {mode !== 'forgot' && (
        <div className="auth-tabs" role="tablist" aria-label="Account access">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'active' : ''}
            onClick={() => onModeChange('login')}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={mode === 'register' ? 'active' : ''}
            onClick={() => onModeChange('register')}
          >
            Register
          </button>
        </div>
      )}
      {mode === 'login' ? (
        <>
          <h2>Welcome back</h2>
          <p className="auth-sub">Sign in to continue to your dashboard.</p>

          <form onSubmit={handleLoginSubmit}>
            <div className="fld">
              <label>Username</label>
              <input
                type="text"
                name="username"
                className="inp"
                placeholder="Enter your registered username"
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
              Sign in
            </button>
          </form>

          <div className="a-link-row">
            <a onClick={() => onModeChange('forgot')}>Forgot password?</a>
            <span className="sep">|</span>
            <a onClick={() => onModeChange('register')}>Create account</a>
          </div>
        </>
      ) : mode === 'forgot' ? (
        <>
          <h2>Reset Password</h2>
          <p className="auth-sub">
            {forgotStep === 1 
              ? 'Enter email or phone to verify your account' 
              : forgotStep === 2 
                ? 'Enter OTP code sent to your phone'
                : 'Enter your new password'}
          </p>

          {forgotStep === 1 && (
            <form onSubmit={(e) => {
              e.preventDefault()
              if (!forgotEmail) {
                alert('Enter email or phone number')
                return
              }
              const isEmail = forgotEmail.includes('@')
              onForgotSubmit ? onForgotSubmit(forgotEmail, isEmail ? 'email' : 'phone') : setForgotStep(2)
            }}>
              <div className="fld">
                <label>Email or Phone Number</label>
                <input
                  type="text"
                  name="forgot"
                  className="inp"
                  placeholder="user@hospital.ke or +2547XXXXXXXX"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary btn-full">
                Send OTP
              </button>
            </form>
          )}

          {forgotStep === 2 && (
            <form onSubmit={(e) => {
              e.preventDefault()
              if (!forgotOtp || forgotOtp.length < 4) {
                alert('Enter valid OTP')
                return
              }
              setForgotStep(3)
            }}>
              <div className="fld">
                <label>OTP Code</label>
                <input
                  type="text"
                  name="otp"
                  className="inp"
                  placeholder="123456"
                  value={forgotOtp}
                  onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                />
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={() => setForgotStep(1)} className="btn btn-ghost">
                  ← Back
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Verify OTP
                </button>
              </div>
            </form>
          )}

          {forgotStep === 3 && (
            <form onSubmit={(e) => {
              e.preventDefault()
              if (!forgotNewPassword || forgotNewPassword.length < 8) {
                alert('Password must be at least 8 characters')
                return
              }
              if (forgotNewPassword !== forgotNewPassword2) {
                alert('Passwords do not match')
                return
              }
              onForgotSubmit ? onForgotSubmit(forgotEmail, 'reset', forgotNewPassword) : alert('Password reset successful!')
              setForgotStep(1)
              setForgotEmail('')
              setForgotOtp('')
              setForgotNewPassword('')
              setForgotNewPassword2('')
              onModeChange('login')
            }}>
              <div className="fld">
                <label>New Password</label>
                <input
                  type="password"
                  name="new_password"
                  className="inp"
                  placeholder="Min 8 characters"
                  value={forgotNewPassword}
                  onChange={(e) => setForgotNewPassword(e.target.value)}
                />
              </div>

              <div className="fld">
                <label>Confirm Password</label>
                <input
                  type="password"
                  name="new_password2"
                  className="inp"
                  placeholder="Repeat password"
                  value={forgotNewPassword2}
                  onChange={(e) => setForgotNewPassword2(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={() => setForgotStep(2)} className="btn btn-ghost">
                  ← Back
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Reset Password
                </button>
              </div>
            </form>
          )}

          <div className="a-link">
            Remember your password?{' '}
            <a onClick={() => { setForgotStep(1); onModeChange('login') }}>Sign in</a>
          </div>
        </>
      ) : (
        <>
          <h2>Create Account</h2>
          <p className="auth-sub">Join NexaCare</p>

          <form onSubmit={(e) => { e.preventDefault() }}>
            {registerStep === 1 && (
              <>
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

{isPatient ? (
                  <>
                    <div className="fld">
                      <label>ID Number</label>
                      <input
                        type="text"
                        name="id_number"
                        className="inp"
                        placeholder="National ID / Passport / Birth Cert"
                        value={registerData.id_number}
                        onChange={handleRegisterChange}
                      />
                    </div>
                    <div className="fld">
                      <label>Date of Birth</label>
                      <input
                        type="date"
                        name="date_of_birth"
                        className="inp"
                        value={registerData.date_of_birth}
                        onChange={handleRegisterChange}
                      />
                      {patientAge !== null && (
                        <small className="hint">
                          {isChild ? 'Child (Parent/Guardian verification required)' : 'Adult (Self verification)'}
                        </small>
                      )}
                    </div>
                    {isChild ? (
                      <div className="fld">
                        <label>Parent/Guardian Phone (for OTP verification)</label>
                        <input
                          type="tel"
                          name="parent_phone"
                          className="inp"
                          placeholder="+2547XXXXXXXX"
                          value={registerData.parent_phone}
                          onChange={handleRegisterChange}
                        />
                        <small className="hint">Verification code will be sent to parent/guardian number</small>
                      </div>
                    ) : (
                      <div className="fld">
                        <label>Phone Number (for OTP verification)</label>
                        <input
                          type="tel"
                          name="phone"
                          className="inp"
                          placeholder="+2547XXXXXXXX"
                          value={registerData.phone}
                          onChange={handleRegisterChange}
                        />
                        <small className="hint">Verification code will be sent to this number</small>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="fld-row">
                      <div className="fld">
                        <label>Staff ID</label>
                        <input
                          type="text"
                          name="staff_id"
                          className="inp"
                          placeholder="e.g., NUR001"
                          value={registerData.staff_id}
                          onChange={handleRegisterChange}
                        />
                      </div>
                      <div className="fld">
                        <label>ID Number</label>
                        <input
                          type="text"
                          name="id_number"
                          className="inp"
                          placeholder="National ID"
                          value={registerData.id_number}
                          onChange={handleRegisterChange}
                        />
                      </div>
                    </div>

                    <div className="fld-row">
                      <div className="fld">
                        <label>Hospital Level</label>
                        <select
                          name="hospital_level"
                          className="inp"
                          value={registerData.hospital_level}
                          onChange={handleRegisterChange}
                        >
                          <option value="">Select Level</option>
                          <option value="Level 1">Level 1 (Dispensary)</option>
                          <option value="Level 2">Level 2 (Health Center)</option>
                          <option value="Level 3">Level 3 (Sub-County)</option>
                          <option value="Level 4">Level 4 (County)</option>
                          <option value="Level 5">Level 5 (Regional)</option>
                          <option value="Level 6">Level 6 (Referral)</option>
                        </select>
                      </div>
                      <div className="fld">
                        <label>Hospital Name</label>
                        <input
                          type="text"
                          name="hospital_name"
                          className="inp"
                          placeholder="e.g., Kenyatta Hospital"
                          value={registerData.hospital_name}
                          onChange={handleRegisterChange}
                        />
                      </div>
                    </div>

                    <div className="fld">
                      <label>Phone Number</label>
                      <input
                        type="tel"
                        name="phone"
                        className="inp"
                        placeholder="+2547XXXXXXXX"
                        value={registerData.phone}
                        onChange={handleRegisterChange}
                      />
                    </div>
                  </>
                )}

                <button type="button" onClick={handleRegisterStep1} className="btn btn-primary btn-full">
                  Continue →
                </button>
              </>
            )}

            {registerStep === 2 && (
              <>
                <div className="otp-notice">
                  <h3>Verify Phone Number</h3>
                  <p>
                    {isPatient 
                      ? isChild 
                        ? `Verification code will be sent to parent/guardian: ${registerData.parent_phone}`
                        : `Verification code will be sent to: ${registerData.phone}`
                      : `Verification code will be sent to: ${registerData.phone}`}
                  </p>
                </div>

                <div className="fld">
                  <label>Enter OTP Code</label>
                  <input
                    type="text"
                    name="otp"
                    className="inp"
                    placeholder="123456"
                    value={otpData.otp}
                    onChange={(e) => setOtpData(prev => ({ ...prev, otp: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                    maxLength={6}
                  />
                </div>

                <div className="btn-row">
                  <button type="button" onClick={() => {
                    let phone = ''
                    if (isPatient) {
                      phone = isChild ? registerData.parent_phone : (registerData.phone || '+254' + registerData.id_number.replace(/\D/g, '').slice(-9))
                    } else {
                      phone = registerData.phone
                    }
                    onRegisterSubmit({ step: 'requestOTP', phone })
                  }} className="btn btn-secondary">
                    Request OTP
                  </button>
                  <button type="button" onClick={handleVerifyOTP} className="btn btn-primary">
                    Verify OTP
                  </button>
                </div>

                <button type="button" onClick={() => setRegisterStep(1)} className="btn btn-link">
                  ← Back
                </button>
              </>
            )}

            {registerStep === 3 && (
              <>
                <div className="otp-success">
                  ✓ Phone verified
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

                <button type="submit" onClick={handleRegisterSubmit} className="btn btn-primary btn-full">
                  Create Account
                </button>

                <button type="button" onClick={() => setRegisterStep(2)} className="btn btn-link">
                  ← Back
                </button>
              </>
            )}
          </form>

          <div className="a-link">
            Already have an account?{' '}
            <a onClick={() => { setRegisterStep(1); onModeChange('login') }}>Sign in</a>
          </div>
        </>
      )}
    </div>
  )
}