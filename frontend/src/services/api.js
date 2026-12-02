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
  pk: patient.id,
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
  transactionRef: payment.transaction_ref || payment.transaction_reference || payment.transactionRef,
  status: payment.status,
  date: formatDateTime(payment.payment_date || payment.created_at),
})

const normalizeMedicalRecord = (record) => ({
  ...record,
  id: record.id,
  patientId: record.patient_id || record.patient,
  patientName: record.patient_name,
  doctorId: record.doctor_id || record.doctor,
  doctorName: record.doctor_name,
  visitDate: formatDateTime(record.visit_date),
  chiefComplaint: record.chief_complaint,
  treatmentPlan: record.treatment_plan,
})

const normalizeLabRequest = (request) => ({
  ...request,
  id: request.lab_no || request.id,
  labNo: request.lab_no || request.id,
  patientId: request.patient_id || request.patient,
  patientName: request.patient_name,
  orderedById: request.ordered_by_id || request.ordered_by,
  orderedBy: request.ordered_by_name,
  testName: request.test_name,
  clinicalNotes: request.clinical_notes,
  createdAt: formatDateTime(request.created_at),
  updatedAt: formatDateTime(request.updated_at),
})

const normalizeLabResult = (result) => ({
  ...result,
  id: result.id,
  labRequestId: result.lab_request_no || result.lab_request || result.lab_request_id,
  labRequestNo: result.lab_request_no || result.lab_request,
  patientName: result.patient_name,
  technicianName: result.technician_name,
  referenceRange: result.reference_range,
  recordedAt: formatDateTime(result.recorded_at),
  forReferral: result.for_referral || false,
  for_referral: result.for_referral || false,
})

const normalizeDrug = (drug) => ({
  ...drug,
  id: drug.id,
  genericName: drug.generic_name,
  reorderLevel: Number(drug.reorder_level ?? drug.reorderLevel ?? 0),
  unitPrice: Number(drug.unit_price ?? drug.unitPrice ?? 0),
})

const normalizePrescriptionItem = (item) => ({
  ...item,
  id: item.id,
  drugId: item.drug,
  drugName: item.drug_name,
})

const normalizePrescription = (prescription) => ({
  ...prescription,
  pk: prescription.id,
  id: prescription.rx_number || prescription.id,
  rxNumber: prescription.rx_number || prescription.id,
  patientId: prescription.patient_id || prescription.patient,
  patientName: prescription.patient_name,
  doctorId: prescription.doctor_id || prescription.doctor,
  doctorName: prescription.doctor_name,
  pharmacistName: prescription.pharmacist_name,
  createdAt: formatDateTime(prescription.created_at),
  dispensedAt: formatDateTime(prescription.dispensed_at),
  items: Array.isArray(prescription.items)
    ? prescription.items.map(normalizePrescriptionItem)
    : [],
})

const normalizeFacility = (facility) => ({
  ...facility,
  id: facility.facility_code || facility.id,
  code: facility.facility_code || facility.id,
  type: facility.facility_type || facility.type,
  contactPhone: facility.contact_phone,
  contactEmail: facility.contact_email,
  status:
    facility.status ||
    (facility.is_active === false ? 'Inactive' : 'Active'),
  departments: Array.isArray(facility.departments)
    ? facility.departments
    : [],
})

const normalizeReferralFeedback = (feedback) => ({
  ...feedback,
  authorName: feedback.author_name,
  facilityName: feedback.facility_name,
  createdAt: formatDateTime(feedback.created_at),
})

const normalizeReferral = (referral) => ({
  ...referral,
  id: referral.referral_no || referral.id,
  referralNo: referral.referral_no || referral.id,
  patientId: referral.patient_id || referral.patient,
  patientName: referral.patient_name,
  createdByName: referral.referring_doctor_name || referral.created_by_name,
  receivedByName: referral.received_by_name,
  fromFacilityId:
    referral.from_facility_code ||
    referral.from_facility_id ||
    referral.from_facility,
  fromFacilityName: referral.from_facility_name || referral.referring_facility,
  toFacilityId:
    referral.to_facility_code ||
    referral.to_facility_id ||
    referral.to_facility,
  toFacilityName: referral.to_facility_name || referral.receiving_facility,
  linkedRecordId: referral.linked_record_id || referral.linked_record,
  specialtyRequired: referral.specialty_required,
  patientNotes: referral.patient_notes || referral.notes,
  testResults: referral.test_results,
  supportingDocuments: Array.isArray(referral.supporting_documents)
    ? referral.supporting_documents
    : [],
  feedbackSummary: referral.feedback_summary,
  requestedAt: formatDateTime(referral.requested_at || referral.created_at),
  acceptedAt: formatDateTime(referral.accepted_at),
  completedAt: formatDateTime(referral.completed_at),
  feedbacks: Array.isArray(referral.feedbacks)
    ? referral.feedbacks.map(normalizeReferralFeedback)
    : [],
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
  transaction_ref: optionalValue(data.transaction_ref || data.transactionRef),
  notes: data.notes,
})

const toMedicalRecordPayload = (data = {}) => ({
  patient_id: data.patient_id || data.patientId,
  doctor_id: optionalValue(data.doctor_id || data.doctorId),
  chief_complaint: data.chief_complaint || data.chiefComplaint,
  history: data.history,
  examination: data.examination,
  diagnosis: data.diagnosis,
  treatment_plan: data.treatment_plan || data.treatmentPlan,
  notes: data.notes,
})

const toLabRequestPayload = (data = {}) => ({
  patient_id: data.patient_id || data.patientId,
  ordered_by_id: optionalValue(data.ordered_by_id || data.orderedById),
  test_name: data.test_name || data.testName,
  test_code: data.test_code || data.testCode,
  priority: data.priority,
  status: data.status,
  clinical_notes: data.clinical_notes || data.clinicalNotes,
})

const toLabResultPayload = (data = {}) => ({
  lab_request_id: data.lab_request_id || data.labRequestId,
  recorded_by_id: optionalValue(data.recorded_by_id || data.recordedById),
  parameter: data.parameter,
  value: data.value,
  unit: data.unit,
  reference_range: data.reference_range || data.referenceRange,
  flag: optionalValue(data.flag),
  notes: data.notes,
  for_referral: data.for_referral || data.forReferral || false,
})

const toDrugPayload = (data = {}) => ({
  name: data.name,
  generic_name: data.generic_name || data.genericName,
  category: data.category,
  form: data.form,
  strength: data.strength,
  stock: Number(data.stock || 0),
  reorder_level: Number(data.reorder_level || data.reorderLevel || 0),
  unit_price: optionalValue(
    data.unit_price ?? data.unitPrice ?? null,
  ),
})

const toPrescriptionPayload = (data = {}) => ({
  patient_id: data.patient_id || data.patientId,
  doctor_id: optionalValue(data.doctor_id || data.doctorId),
  status: data.status,
  notes: data.notes,
  dispensed_at: optionalValue(data.dispensed_at || data.dispensedAt),
})

const toPrescriptionItemPayload = (data = {}) => ({
  prescription: data.prescription,
  drug: data.drug || data.drugId,
  dosage: data.dosage,
  frequency: data.frequency,
  duration: data.duration,
  quantity: Number(data.quantity || 0),
  instructions: data.instructions,
})

const toFacilityPayload = (data = {}) => ({
  name: data.name,
  facility_type: data.facility_type || data.type,
  county: data.county,
  town: data.town,
  departments: Array.isArray(data.departments)
    ? data.departments
    : String(data.departments || '')
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
  contact_phone: data.contact_phone || data.contactPhone,
  contact_email: data.contact_email || data.contactEmail,
  address: data.address,
  is_active:
    data.is_active !== undefined
      ? data.is_active
      : data.status !== 'Inactive',
})

const toReferralPayload = (data = {}) => ({
  patient_id: data.patient_id || data.patientId,
  referring_doctor_id: optionalValue(
    data.referring_doctor_id || data.referringDoctorId,
  ),
  from_facility_id: optionalValue(data.from_facility_id || data.fromFacilityId),
  to_facility_id: optionalValue(data.to_facility_id || data.toFacilityId),
  linked_record_id: optionalValue(data.linked_record_id || data.linkedRecordId),
  referring_facility: data.referring_facility || data.fromFacilityName,
  receiving_facility: data.receiving_facility || data.toFacilityName,
  receiving_department: data.receiving_department || data.receivingDepartment,
  reason: data.reason,
  specialty_required: data.specialty_required || data.specialtyRequired,
  priority: data.priority,
  status: data.status,
  clinical_summary: data.clinical_summary || data.diagnosis,
  diagnosis: data.diagnosis,
  patient_notes: data.patient_notes || data.patientNotes,
  test_results: data.test_results || data.testResults,
  supporting_documents: data.supporting_documents || data.supportingDocuments || [],
  notes: data.notes,
  feedback_summary: data.feedback_summary || data.feedbackSummary,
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

  forgotPassword: (email) =>
    apiFetch('/auth/password-reset/', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  sendOTP: (phone) =>
    apiFetch('/auth/send-otp/', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    }),

  verifyOTP: (phone, otp) =>
    apiFetch('/auth/verify-otp/', {
      method: 'POST',
      body: JSON.stringify({ phone, otp }),
    }),

  completeRegistration: (userData, otpVerified) =>
    apiFetch('/auth/register/', {
      method: 'POST',
      body: JSON.stringify({ ...userData, otp_verified: otpVerified }),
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
 * Medical Record APIs
 */
export const medicalRecordAPI = {
  list: async (query = '') =>
    collection(await apiFetch(`/medical-records/?search=${query}`)).map(normalizeMedicalRecord),

  get: async (id) => normalizeMedicalRecord(await apiFetch(`/medical-records/${id}/`)),

  create: async (data) =>
    normalizeMedicalRecord(
      await apiFetch('/medical-records/', {
        method: 'POST',
        body: JSON.stringify(toMedicalRecordPayload(data)),
      }),
    ),

  update: async (id, data) =>
    normalizeMedicalRecord(
      await apiFetch(`/medical-records/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(toMedicalRecordPayload(data)),
      }),
    ),
}

/**
 * Laboratory APIs
 */
export const labRequestAPI = {
  list: async (query = '') =>
    collection(await apiFetch(`/lab-requests/?search=${query}`)).map(normalizeLabRequest),

  get: async (id) => normalizeLabRequest(await apiFetch(`/lab-requests/${id}/`)),

  create: async (data) =>
    normalizeLabRequest(
      await apiFetch('/lab-requests/', {
        method: 'POST',
        body: JSON.stringify(toLabRequestPayload(data)),
      }),
    ),

  update: async (id, data) =>
    normalizeLabRequest(
      await apiFetch(`/lab-requests/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(toLabRequestPayload(data)),
      }),
    ),
}

export const labResultAPI = {
  list: async (query = '') =>
    collection(await apiFetch(`/lab-results/?search=${query}`)).map(normalizeLabResult),

  get: async (id) => normalizeLabResult(await apiFetch(`/lab-results/${id}/`)),

  create: async (data) =>
    normalizeLabResult(
      await apiFetch('/lab-results/', {
        method: 'POST',
        body: JSON.stringify(toLabResultPayload(data)),
      }),
    ),

  update: async (id, data) =>
    normalizeLabResult(
      await apiFetch(`/lab-results/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(toLabResultPayload(data)),
      }),
    ),
}

/**
 * Pharmacy APIs
 */
export const drugAPI = {
  list: async () => collection(await apiFetch('/drugs/')).map(normalizeDrug),

  create: async (data) =>
    normalizeDrug(
      await apiFetch('/drugs/', {
        method: 'POST',
        body: JSON.stringify(toDrugPayload(data)),
      }),
    ),

  update: async (id, data) =>
    normalizeDrug(
      await apiFetch(`/drugs/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(toDrugPayload(data)),
      }),
    ),
}

export const prescriptionAPI = {
  list: async () => collection(await apiFetch('/prescriptions/')).map(normalizePrescription),

  get: async (id) => normalizePrescription(await apiFetch(`/prescriptions/${id}/`)),

  create: async (data) =>
    normalizePrescription(
      await apiFetch('/prescriptions/', {
        method: 'POST',
        body: JSON.stringify(toPrescriptionPayload(data)),
      }),
    ),

  update: async (id, data) =>
    normalizePrescription(
      await apiFetch(`/prescriptions/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(toPrescriptionPayload(data)),
      }),
    ),

  dispense: async (id, data = {}) =>
    normalizePrescription(
      await apiFetch(`/prescriptions/${id}/dispense/`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    ),
}

export const prescriptionItemAPI = {
  create: async (data) =>
    normalizePrescriptionItem(
      await apiFetch('/prescription-items/', {
        method: 'POST',
        body: JSON.stringify(toPrescriptionItemPayload(data)),
      }),
    ),
}

/**
 * Facility and referral APIs
 */
export const facilityAPI = {
  list: async () => collection(await apiFetch('/facilities/')).map(normalizeFacility),

  create: async (data) =>
    normalizeFacility(
      await apiFetch('/facilities/', {
        method: 'POST',
        body: JSON.stringify(toFacilityPayload(data)),
      }),
    ),

  update: async (id, data) =>
    normalizeFacility(
      await apiFetch(`/facilities/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(toFacilityPayload(data)),
      }),
    ),

  delete: (id) =>
    apiFetch(`/facilities/${id}/`, {
      method: 'DELETE',
    }),
}

export const referralAPI = {
  list: async () => collection(await apiFetch('/referrals/')).map(normalizeReferral),

  get: async (id) => normalizeReferral(await apiFetch(`/referrals/${id}/`)),

  create: async (data) =>
    normalizeReferral(
      await apiFetch('/referrals/', {
        method: 'POST',
        body: JSON.stringify(toReferralPayload(data)),
      }),
    ),

  update: async (id, data) =>
    normalizeReferral(
      await apiFetch(`/referrals/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(toReferralPayload(data)),
      }),
    ),

  accept: async (id) =>
    normalizeReferral(
      await apiFetch(`/referrals/${id}/accept/`, {
        method: 'POST',
      }),
    ),

  complete: async (id, data = {}) =>
    normalizeReferral(
      await apiFetch(`/referrals/${id}/complete/`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    ),

  addFeedback: async (id, data) =>
    normalizeReferral(
      await apiFetch(`/referrals/${id}/add_feedback/`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    ),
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
