import axios from 'axios'

// Config
const API_BASE_URL = window.API_BASE_URL || '/api'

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
    const token = localStorage.getItem('token')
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
  list: (query = '') => apiFetch(`/patients/?search=${query}`),

  get: (id) => apiFetch(`/patients/${id}/`),

  create: (data) =>
    apiFetch('/patients/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id, data) =>
    apiFetch(`/patients/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (id) =>
    apiFetch(`/patients/${id}/`, {
      method: 'DELETE',
    }),

  markDeceased: (id) =>
    apiFetch(`/patients/${id}/mark_deceased/`, {
      method: 'POST',
    }),
}

/**
 * Appointment APIs
 */
export const appointmentAPI = {
  list: (query = '') => apiFetch(`/appointments/?search=${query}`),

  get: (id) => apiFetch(`/appointments/${id}/`),

  create: (data) =>
    apiFetch('/appointments/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id, data) =>
    apiFetch(`/appointments/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (id) =>
    apiFetch(`/appointments/${id}/`, {
      method: 'DELETE',
    }),
}

/**
 * Invoice APIs
 */
export const invoiceAPI = {
  list: (query = '') => apiFetch(`/invoices/?search=${query}`),

  get: (id) => apiFetch(`/invoices/${id}/`),

  create: (data) =>
    apiFetch('/invoices/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id, data) =>
    apiFetch(`/invoices/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
}

/**
 * Payment APIs
 */
export const paymentAPI = {
  list: (query = '') => apiFetch(`/payments/?search=${query}`),

  get: (id) => apiFetch(`/payments/${id}/`),

  create: (data) =>
    apiFetch('/payments/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
}

/**
 * User APIs
 */
export const userAPI = {
  list: () => apiFetch('/users/'),

  get: (id) => apiFetch(`/users/${id}/`),

  create: (data) =>
    apiFetch('/users/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id, data) =>
    apiFetch(`/users/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (id) =>
    apiFetch(`/users/${id}/`, {
      method: 'DELETE',
    }),
}

export default apiClient
