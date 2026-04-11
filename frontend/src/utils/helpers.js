/**
 * UI Utilities - Preserved from original ui.js and app.js
 * Common helper functions adapted for React
 */

/**
 * Color generation based on name
 */
export const gradCol = (name) => {
  const colors = [
    '#00d4ff', '#1adb8a', '#ffb347',
    '#ff4d6d', '#a78bfa', '#38bdf8',
  ]
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return colors[Math.abs(hash) % colors.length]
}

/**
 * Format KSh currency
 */
export const fmtKsh = (value) => {
  return new Intl.NumberFormat('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

/**
 * Status badge renderer
 */
export const stBadge = (status) => {
  const badges = {
    'Active': 'bc',
    'Active (local mode)': 'bc',
    'Inactive': 'bn',
    'Stable': 'bg',
    'Critical': 'br',
    'Completed': 'bg',
    'Pending': 'ba',
    'In Progress': 'bc',
    'Scheduled': 'bs',
    'Confirmed': 'bg',
    'Cancelled': 'br',
    'Paid': 'bg',
    'Partially Paid': 'ba',
    'Issued': 'bs',
    'Overdue': 'br',
    'Deceased': 'br',
  }
  const className = badges[status] || 'bn'
  return `<span class="badge ${className}"><span class="bdot"></span>${status}</span>`
}

/**
 * Appointment badge renderer
 */
export const apptBadge = (status) => {
  const badges = {
    'Scheduled': 'bs',
    'Confirmed': 'bg',
    'In Progress': 'bc',
    'Completed': 'bg',
    'Cancelled': 'br',
    'Urgent': 'br',
  }
  const className = badges[status] || 'bn'
  return `<span class="badge ${className}"><span class="bdot"></span>${status}</span>`
}

/**
 * Flag badge for lab results
 */
export const flagBadge = (flag) => {
  const badges = {
    'normal': `<span class="badge bg" style="display:inline-flex"><span class="bdot"></span>Normal</span>`,
    'high': `<span class="badge br" style="display:inline-flex"><span class="bdot"></span>High</span>`,
    'low': `<span class="badge ba" style="display:inline-flex"><span class="bdot"></span>Low</span>`,
  }
  return badges[flag] || badges.normal
}

/**
 * Generate initials from name
 */
export const getInitials = (name) => {
  if (!name) return '—'
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

/**
 * Validate email
 */
export const validateEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

/**
 * Validate phone number
 */
export const validatePhone = (phone) => {
  return /^[\+]?[0-9\s\-\(\)]{10,}$/.test(phone)
}

/**
 * Generate random ID
 */
export const generateId = (prefix = '') => {
  return `${prefix}${Math.random().toString(36).substring(2, 10).toUpperCase()}`
}

/**
 * Format date
 */
export const formatDate = (date) => {
  if (!date) return '—'
  if (typeof date === 'string') {
    date = new Date(date)
  }
  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

/**
 * Format time
 */
export const formatTime = (time) => {
  if (!time) return '—'
  if (typeof time === 'string') {
    time = new Date(time)
  }
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(time)
}

/**
 * Format datetime
 */
export const formatDateTime = (datetime) => {
  if (!datetime) return '—'
  if (typeof datetime === 'string') {
    datetime = new Date(datetime)
  }
  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(datetime)
}

/**
 * Local storage helpers
 */
export const storage = {
  set: (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch (e) {
      console.error('Storage error:', e)
    }
  },
  get: (key) => {
    try {
      const item = localStorage.getItem(key)
      return item ? JSON.parse(item) : null
    } catch (e) {
      console.error('Storage error:', e)
      return null
    }
  },
  remove: (key) => {
    try {
      localStorage.removeItem(key)
    } catch (e) {
      console.error('Storage error:', e)
    }
  },
  clear: () => {
    try {
      localStorage.clear()
    } catch (e) {
      console.error('Storage error:', e)
    }
  },
}

/**
 * Password strength checker
 */
export const getPasswordStrength = (password) => {
  let strength = 0
  if (password.length >= 8) strength += 25
  if (password.match(/[a-z]/)) strength += 25
  if (password.match(/[A-Z]/)) strength += 25
  if (password.match(/[0-9]/)) strength += 25
  return strength
}

export default {
  gradCol,
  fmtKsh,
  stBadge,
  apptBadge,
  flagBadge,
  getInitials,
  validateEmail,
  validatePhone,
  generateId,
  formatDate,
  formatTime,
  formatDateTime,
  storage,
  getPasswordStrength,
}
