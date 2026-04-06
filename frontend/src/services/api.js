import axios from 'axios'

import { formatDate, formatDateTime, formatTime } from '../utils/helpers'
import { API_BASE_URL, DEFAULT_USER_PASSWORD } from '../utils/constants'

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add token to requests
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')?.replace(/^"|"$/g, '')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

/**
 * Wrapper for API calls - preserved from vanilla JS apiFetch
 */
export const apiFetch = async (path, options = {}) => {
  try {
    const method = options.method?.toUpperCase() || 'GET'
    const response = await apiClient({
      url: path,
      method,
      data: options.body ? JSON.parse(options.body) : undefined,
      ...options,
    })
    return response.data
  } catch (error) {
    const message = error.response?.data?.detail || error.message
    throw new Error(message)
  }
}

const collection = (data) => (Array.isArray(data) ? data : data?.results || [])
const optionalValue = (value) => (value === '' || value === null ? undefined : value)

const splitName = (name = '') => {
  const [firstName = '', ...rest] = name.trim().split(/\s+/)
  return {
    first_name: firstName,
    last_name: rest.join(' '),
  }
}

const normalizeUser = (user) => ({
  ...user,
  id: user.id,
  name:
    user.name ||
    `${user.first_name || ''} ${user.last_name || ''}`.trim() ||
    user.username,
  status: user.status || (user.is_active === false ? 'Inactive' : 'Active'),
  dept: user.dept || user.department || '',
})

const normalizePatient = (patient) => ({
  ...patient,
  id: patient.patient_no || patient.id,
  name: patient.full_name,
  age: patient.age,
  sex: patient.gender,
  cond: patient.current_condition || patient.medical_history || '—',
  visit: formatDate(patient.updated_at || patient.created_at || patient.date_of_birth),
  blood: patient.blood_type || '—',
  ph: patient.phone || '—',
  dob: patient.date_of_birth,
  ins: patient.insurance_number || patient.insurance_provider || '—',
  allergy: patient.allergies || 'None',
})

const normalizeAppointment = (appointment) => ({
  ...appointment,
  id: appointment.appointment_no || appointment.id,
  t: formatTime(appointment.scheduled_at),
  p: appointment.patient_name || appointment.patient,
  d: appointment.doctor_name || 'Unassigned',
  type: appointment.reason,
  s: appointment.status,
})

const normalizeInvoice = (invoice) => ({
  ...invoice,
  id: invoice.invoice_no || invoice.id,
  patient: invoice.patient_name || invoice.patient,
  service: invoice.appointment_no || invoice.notes || 'General Service',
  total: Number(invoice.total_amount || 0),
  balance: Number(invoice.balance || 0),
  status: invoice.status,
  due: invoice.due_date,
})

const normalizePayment = (payment) => ({
  ...payment,
  id: payment.payment_no || payment.id,
  patient: payment.patient_name || payment.patient,
  invoice: payment.invoice_no || payment.invoice,
  amount: Number(payment.amount || 0),
  method: payment.payment_method,
  status: payment.status,
  date: formatDateTime(payment.payment_date || payment.created_at),
})

const toUserPayload = (data = {}, { includePassword = false } = {}) => {
  const nameParts = splitName(data.name || '')
  const payload = {
    username: data.username || data.email,
    email: data.email,
    first_name: data.first_name || nameParts.first_name,
    last_name: data.last_name || nameParts.last_name,
    role: data.role,
    department: data.department || data.dept || '',
    is_active: (data.status || 'Active') === 'Active',
  }
  if (includePassword) {
    payload.password = data.password || DEFAULT_USER_PASSWORD
  }
  return payload
}

const toPatientPayload = (data = {}) => ({
  full_name: data.full_name || data.name,
  date_of_birth: data.date_of_birth || data.dob,
  gender: data.gender || data.sex,
  blood_type: data.blood_type || data.blood,
  phone: data.phone || data.phone_number,
  email: data.email,
  current_condition: data.current_condition || data.condition,
  medical_history: data.medical_history || data.condition,
  insurance_provider: data.insurance_provider || data.insurance,
  insurance_number: data.insurance_number || data.insurance_id || data.insId,
  allergies: data.allergies || data.allergy,
  status: data.status,
})

const toAppointmentPayload = (data = {}) => ({
  patient_id: data.patient_id || data.patientId,
  doctor_id: data.doctor_id || data.doctorId,
  appointment_date: data.appointment_date || data.date,
  appointment_time: data.appointment_time || data.time,
  appointment_type: data.appointment_type || data.type,
  reason: data.reason || data.appointment_type || data.type,
  department: data.department,
  priority: data.priority,
  notes: data.notes,
})

const toInvoicePayload = (data = {}) => ({
  patient_id: data.patient_id || data.patientId,
  appointment_id: optionalValue(data.appointment_id || data.appointmentId),
  amount: data.amount || data.total_amount,
  due_date: data.due_date || data.dueDate,
  payment_method: optionalValue(data.payment_method || data.paymentMethod),
  notes: data.notes,
})

const toPaymentPayload = (data = {}) => ({
  invoice_id: data.invoice_id || data.invoiceId || data.invoice,
  patient_id: optionalValue(data.patient_id || data.patientId),
  amount: data.amount,
  payment_method: optionalValue(data.payment_method || data.paymentMethod || data.method),
  notes: data.notes,
})

/**
 * Auth APIs
 */
export const authAPI = {
  login: (username, password) =>
    apiFetch('/auth/token/', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  refresh: (refreshToken) =>
    apiFetch('/auth/token/refresh/', {
      method: 'POST',
      body: JSON.stringify({ refresh: refreshToken }),
    }),

  getMe: () => apiFetch('/auth/me/'),

  register: (userData) =>
    apiFetch('/auth/register/', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),

  changePassword: (currentPassword, newPassword) =>
    apiFetch('/auth/change-password/', {
      method: 'POST',
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    }),
}

/**
 * Patient APIs
 */
export const patientAPI = {
  list: async (query = '') =>
    collection(await apiFetch(`/patients/?search=${query}`)).map(normalizePatient),

  get: async (id) => normalizePatient(await apiFetch(`/patients/${id}/`)),

  create: async (data) =>
    normalizePatient(
      await apiFetch('/patients/', {
        method: 'POST',
        body: JSON.stringify(toPatientPayload(data)),
      }),
    ),

  update: async (id, data) =>
    normalizePatient(
      await apiFetch(`/patients/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(toPatientPayload(data)),
      }),
    ),

  delete: (id) =>
    apiFetch(`/patients/${id}/`, {
      method: 'DELETE',
    }),

  markDeceased: async (id) =>
    normalizePatient(
      await apiFetch(`/patients/${id}/mark_deceased/`, {
        method: 'POST',
      }),
    ),
}

/**
 * Appointment APIs
 */
export const appointmentAPI = {
  list: async (query = '') =>
    collection(await apiFetch(`/appointments/?search=${query}`)).map(normalizeAppointment),

  get: async (id) => normalizeAppointment(await apiFetch(`/appointments/${id}/`)),

  create: async (data) =>
    normalizeAppointment(
      await apiFetch('/appointments/', {
        method: 'POST',
        body: JSON.stringify(toAppointmentPayload(data)),
      }),
    ),

  update: async (id, data) =>
    normalizeAppointment(
      await apiFetch(`/appointments/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(toAppointmentPayload(data)),
      }),
    ),

  delete: (id) =>
    apiFetch(`/appointments/${id}/`, {
      method: 'DELETE',
    }),
}

/**
 * Invoice APIs
 */
export const invoiceAPI = {
  list: async (query = '') =>
    collection(await apiFetch(`/invoices/?search=${query}`)).map(normalizeInvoice),

  get: async (id) => normalizeInvoice(await apiFetch(`/invoices/${id}/`)),

  create: async (data) =>
    normalizeInvoice(
      await apiFetch('/invoices/', {
        method: 'POST',
        body: JSON.stringify(toInvoicePayload(data)),
      }),
    ),

  update: async (id, data) =>
    normalizeInvoice(
      await apiFetch(`/invoices/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(toInvoicePayload(data)),
      }),
    ),

  delete: (id) =>
    apiFetch(`/invoices/${id}/`, {
      method: 'DELETE',
    }),
}

/**
 * Payment APIs
 */
export const paymentAPI = {
  list: async (query = '') =>
    collection(await apiFetch(`/payments/?search=${query}`)).map(normalizePayment),

  get: async (id) => normalizePayment(await apiFetch(`/payments/${id}/`)),

  create: async (data) =>
    normalizePayment(
      await apiFetch('/payments/', {
        method: 'POST',
        body: JSON.stringify(toPaymentPayload(data)),
      }),
    ),
}

/**
 * User APIs
 */
export const userAPI = {
  list: async () => collection(await apiFetch('/users/')).map(normalizeUser),

  get: async (id) => normalizeUser(await apiFetch(`/users/${id}/`)),

  create: async (data) =>
    normalizeUser(
      await apiFetch('/users/', {
        method: 'POST',
        body: JSON.stringify(toUserPayload(data, { includePassword: true })),
      }),
    ),

  update: async (id, data) =>
    normalizeUser(
      await apiFetch(`/users/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(toUserPayload(data)),
      }),
    ),

  delete: (id) =>
    apiFetch(`/users/${id}/`, {
      method: 'DELETE',
    }),
}

export default apiClient
