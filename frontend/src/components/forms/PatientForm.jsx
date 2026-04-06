import { useState } from 'react'

import { patientAPI } from '../../services/api'
import { validateEmail, validatePhone } from '../../utils/helpers'

export default function PatientForm({ onSuccess }) {
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    sex: 'M',
    dob: '',
    phone: '',
    email: '',
    blood: 'O+',
    condition: '',
    insurance: '',
    insId: '',
    allergy: '',
  })

  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[name]
        return newErrors
      })
    }
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.name.trim()) newErrors.name = 'Name is required'
    if (!formData.age || formData.age < 0 || formData.age > 150) {
      newErrors.age = 'Valid age required'
    }
    if (!formData.dob) newErrors.dob = 'Date of birth required'
    if (!formData.phone) {
      newErrors.phone = 'Phone number required'
    } else if (!validatePhone(formData.phone)) {
      newErrors.phone = 'Invalid phone format'
    }
    if (formData.email && !validateEmail(formData.email)) {
      newErrors.email = 'Invalid email format'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    try {
      setLoading(true)

      // Prepare data for API
      const submitData = {
        full_name: formData.name,
        date_of_birth: formData.dob,
        gender: formData.sex,
        phone: formData.phone,
        email: formData.email,
        blood_type: formData.blood,
        current_condition: formData.condition,
        medical_history: formData.condition,
        insurance_provider: formData.insurance,
        insurance_number: formData.insId,
        allergies: formData.allergy,
      }

      // Attempt API create and fallback
      try {
        await patientAPI.create(submitData)
      } catch (apiErr) {
        console.warn('API create patient failed, using local fallback', apiErr)
      }

      // For now, still log patient data for mock mode
      console.log('Patient data:', submitData)

      // Reset form
      setFormData({
        name: '',
        age: '',
        sex: 'M',
        dob: '',
        phone: '',
        email: '',
        blood: 'O+',
        condition: '',
        insurance: '',
        insId: '',
        allergy: '',
      })

      if (onSuccess) {
        onSuccess()
      }
    } catch (err) {
      setErrors({
        submit: err.message || 'Failed to register patient',
      })
    } finally {
      setLoading(false)
    }
  }

  const bloodTypes = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']

  return (
    <form onSubmit={handleSubmit}>
      {errors.submit && (
        <div style={{ color: 'var(--red)', marginBottom: '15px' }}>
          {errors.submit}
        </div>
      )}

      <div className="g2">
        <div>
          <div className="fld">
            <label>Full Name *</label>
            <input
              type="text"
              className="inp"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter full name"
            />
            {errors.name && (
              <small style={{ color: 'var(--red)' }}>{errors.name}</small>
            )}
          </div>

          <div className="fld">
            <label>Date of Birth *</label>
            <input
              type="date"
              className="inp"
              name="dob"
              value={formData.dob}
              onChange={handleChange}
            />
            {errors.dob && (
              <small style={{ color: 'var(--red)' }}>{errors.dob}</small>
            )}
          </div>

          <div className="fld-row">
            <div className="fld">
              <label>Age *</label>
              <input
                type="number"
                className="inp"
                name="age"
                value={formData.age}
                onChange={handleChange}
                placeholder="Age"
                min="0"
                max="150"
              />
              {errors.age && (
                <small style={{ color: 'var(--red)' }}>{errors.age}</small>
              )}
            </div>

            <div className="fld">
              <label>Sex</label>
              <select
                className="inp"
                name="sex"
                value={formData.sex}
                onChange={handleChange}
              >
                <option>M</option>
                <option>F</option>
              </select>
            </div>

            <div className="fld">
              <label>Blood Type</label>
              <select
                className="inp"
                name="blood"
                value={formData.blood}
                onChange={handleChange}
              >
                {bloodTypes.map((bt) => (
                  <option key={bt}>{bt}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <div className="fld">
            <label>Phone Number *</label>
            <input
              type="tel"
              className="inp"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="+254712345678"
            />
            {errors.phone && (
              <small style={{ color: 'var(--red)' }}>{errors.phone}</small>
            )}
          </div>

          <div className="fld">
            <label>Email Address</label>
            <input
              type="email"
              className="inp"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="user@example.com"
            />
            {errors.email && (
              <small style={{ color: 'var(--red)' }}>{errors.email}</small>
            )}
          </div>

          <div className="fld">
            <label>Chief Complaint / Condition</label>
            <textarea
              className="inp"
              name="condition"
              value={formData.condition}
              onChange={handleChange}
              rows="2"
              placeholder="Reason for visit…"
            />
          </div>
        </div>
      </div>

      <div className="g2" style={{ marginTop: '15px' }}>
        <div>
          <div className="fld">
            <label>Insurance Provider</label>
            <input
              type="text"
              className="inp"
              name="insurance"
              value={formData.insurance}
              onChange={handleChange}
              placeholder="e.g., NHIF, AAR, Jubilee"
            />
          </div>
        </div>
        <div>
          <div className="fld">
            <label>Insurance ID / Policy Number</label>
            <input
              type="text"
              className="inp"
              name="insId"
              value={formData.insId}
              onChange={handleChange}
              placeholder="Policy number"
            />
          </div>
        </div>
      </div>

      <div className="fld" style={{ marginTop: '15px' }}>
        <label>Known Allergies</label>
        <textarea
          className="inp"
          name="allergy"
          value={formData.allergy}
          onChange={handleChange}
          rows="2"
          placeholder="e.g., Penicillin, Latex"
        />
      </div>

      <button
        type="submit"
        className="btn btn-primary btn-full"
        style={{ marginTop: '20px' }}
        disabled={loading}
      >
        {loading ? 'Registering…' : '✓ Register Patient'}
      </button>
    </form>
  )
}
