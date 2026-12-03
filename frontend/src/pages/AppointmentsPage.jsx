import { useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { appointmentAPI, invoiceAPI, paymentAPI, patientAPI, referralAPI } from '../services/api'
import { APPTS, PATS, FIN_INVOICES, FIN_PAYMENTS, REFERRALS } from '../utils/mockData'
import { fmtKsh, formatDate } from '../utils/helpers'
import PatientJourneyStepper from '../components/common/PatientJourneyStepper'

const matchesUser = (value = '', userName = '') => {
  const normalizedValue = value.toLowerCase()
  const normalizedUser = userName.toLowerCase().trim()

  if (!normalizedUser) return false
  if (normalizedValue.includes(normalizedUser)) return true

  return normalizedUser
    .split(/\s+/)
    .filter((token) => token.length > 2)
    .some((token) => normalizedValue.includes(token))
}

const appointmentPrices = {
  'General Consultation': 500,
  'Follow-up': 300,
  'Emergency': 800,
  'Specialist': 1000,
  'Procedure': 2000,
  'Lab Test': 800,
  'Ultrasound': 1500,
  'X-Ray': 1200,
}

export default function AppointmentsPage() {
  const { toast, user } = useApp()
  const [appointments, setAppointments] = useState([])
  const [patients, setPatients] = useState([])
  const [invoices, setInvoices] = useState([])
  const [payments, setPayments] = useState([])
  const [referrals, setReferrals] = useState([])
  const [loading, setLoading] = useState(false)
  const [showQuickBook, setShowQuickBook] = useState(true)
  const [showBilling, setShowBilling] = useState(false)
  const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [patientBillingHistory, setPatientBillingHistory] = useState({ invoices: [], payments: [] })
  const [billingForm, setBillingForm] = useState({
    services: [],
    paymentMethod: '',
    notes: '',
  })
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    method: 'cash',
    transactionRef: '',
  })

  const [quickBook, setQuickBook] = useState({
    patientId: '',
    date: '',
    time: '',
    type: 'General Consultation',
  })

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (user?.role !== 'Patient') return
    const matchedPatient = PATS.find((patient) => matchesUser(patient.name, user?.name || ''))
    if (matchedPatient) {
      setQuickBook((prev) => ({ ...prev, patientId: prev.patientId || matchedPatient.id }))
    }
  }, [user])

  async function loadData() {
    try {
      setLoading(true)
      const [apptData, patData, invData, payData, refData] = await Promise.all([
        appointmentAPI.list(),
        patientAPI.list(),
        invoiceAPI.list(),
        paymentAPI.list(),
        referralAPI.list(),
      ])
      setAppointments(Array.isArray(apptData) && apptData.length ? apptData : APPTS)
      setPatients(Array.isArray(patData) ? patData : PATS)
      setInvoices(Array.isArray(invData) ? invData : FIN_INVOICES)
      setPayments(Array.isArray(payData) ? payData : FIN_PAYMENTS)
      setReferrals(Array.isArray(refData) ? refData : REFERRALS)
    } catch (err) {
      setAppointments(APPTS)
      setPatients(PATS)
      setInvoices(FIN_INVOICES)
      setPayments(FIN_PAYMENTS)
      setReferrals(REFERRALS)
      toast('Backend unavailable, using local data', 'warn')
    } finally {
      setLoading(false)
    }
  }

  const canBook = ['Health Records Officer', 'Administrator', 'Patient', 'Doctor'].includes(user?.role || '')
  const canBill = ['Finance Officer', 'Administrator'].includes(user?.role || '')

  const filterAppointmentsByRole = (items) => {
    if (user?.role === 'Patient') {
      return items.filter((item) => matchesUser(item.p || item.patient_name || '', user?.name || ''))
    }
    if (user?.role === 'Doctor') {
      return items.filter((item) => matchesUser(item.d || item.doctor_name || '', user?.name || ''))
    }
    return items
  }

  async function loadPatientBillingHistory(patientId) {
    const patientInvoices = invoices.filter(inv => 
      inv.patientId === patientId || inv.patient === patientId
    )
    const patientPayments = payments.filter(pay => 
      patientInvoices.some(inv => inv.id === pay.invoice)
    )
    setPatientBillingHistory({ invoices: patientInvoices, payments: patientPayments })
  }

  async function handleSelectAppointment(appt) {
    setSelectedAppointment(appt)
    const patientId = appt.patient_id || appt.patientId || appt.p
    if (patientId) {
      await loadPatientBillingHistory(patientId)
    }
    setBillingForm({ services: [], paymentMethod: '', notes: '' })
    setShowBilling(true)
  }

  function addService(serviceType) {
    const price = appointmentPrices[serviceType] || 500
    const existing = billingForm.services.find(s => s.type === serviceType)
    if (existing) {
      setBillingForm({
        ...billingForm,
        services: billingForm.services.map(s => 
          s.type === serviceType ? { ...s, quantity: s.quantity + 1 } : s
        )
      })
    } else {
      setBillingForm({
        ...billingForm,
        services: [...billingForm.services, { type: serviceType, label: serviceType, price, quantity: 1 }]
      })
    }
  }

  function removeService(index) {
    setBillingForm({
      ...billingForm,
      services: billingForm.services.filter((_, i) => i !== index)
    })
  }

  function calculateTotal() {
    return billingForm.services.reduce((sum, s) => sum + (s.price * s.quantity), 0)
  }

  async function handleGenerateBill() {
    if (!selectedAppointment) {
      toast('Select an appointment first', 'err')
      return
    }
    if (billingForm.services.length === 0) {
      toast('Add at least one service', 'err')
      return
    }

    const patientId = selectedAppointment.patient_id || selectedAppointment.patientId || selectedAppointment.p
    const patient = patients.find(p => p.id === patientId) || { name: patientId }
    const total = calculateTotal()

    try {
      let created
      try {
        created = await invoiceAPI.create({
          patient_id: patientId,
          amount: total,
          notes: JSON.stringify(billingForm.services),
          appointment_id: selectedAppointment.id,
        })
      } catch (apiErr) {
        console.warn('Invoice create failed', apiErr)
      }

      const referral = referrals.find(r => r.patientId === patientId && r.status === 'Pending')
      
      const invoice = {
        id: created?.id || `INV-${Date.now()}`,
        patient: patient?.name || patientId,
        patientId: patientId,
        services: billingForm.services,
        referredFrom: referral?.fromFacilityName || null,
        total: total,
        balance: total,
        status: 'Issued',
        paymentMethod: billingForm.paymentMethod,
        appointmentId: selectedAppointment.id,
        createdAt: new Date().toLocaleString('en-GB'),
      }

      setInvoices(prev => [invoice, ...prev])
      setBillingForm({ services: [], paymentMethod: '', notes: '' })
      toast(`Bill generated: ${fmtKsh(total)}`, 'ok')
    } catch (err) {
      toast(err.message || 'Failed to generate bill', 'err')
    }
  }

  async function handleRecordPayment() {
    if (!selectedAppointment || !paymentForm.amount) {
      toast('Amount required', 'err')
      return
    }

    const patientId = selectedAppointment.patient_id || selectedAppointment.patientId || selectedAppointment.p
    const patient = patients.find(p => p.id === patientId) || { name: patientId }
    const amount = parseFloat(paymentForm.amount)

    const existingInvoice = invoices.find(inv => 
      inv.patientId === patientId && inv.balance > 0
    )

    try {
      const invoiceId = existingInvoice?.id || `INV-${Date.now()}`
      
      let created
      try {
        created = await paymentAPI.create({
          invoice_id: invoiceId,
          amount: amount,
          method: paymentForm.method,
          transaction_ref: paymentForm.transactionRef,
        })
      } catch (apiErr) {
        console.warn('Payment create failed', apiErr)
      }

      const payment = {
        id: created?.id || `PAY-${Date.now()}`,
        patient: patient?.name || patientId,
        invoice: invoiceId,
        amount: amount,
        method: paymentForm.method,
        transactionRef: paymentForm.transactionRef,
        status: 'Completed',
        date: new Date().toLocaleString('en-GB'),
      }

      setPayments(prev => [payment, ...prev])
      
      if (existingInvoice) {
        const newBalance = Math.max(0, existingInvoice.balance - amount)
        setInvoices(prev => prev.map(inv => 
          inv.id === existingInvoice.id 
            ? { ...inv, balance: newBalance, status: newBalance === 0 ? 'Paid' : 'Partially Paid' }
            : inv
        ))
      }

      setPaymentForm({ amount: '', method: 'cash', transactionRef: '' })
      toast(`Payment of ${fmtKsh(amount)} recorded`, 'ok')
    } catch (err) {
      toast(err.message || 'Failed to record payment', 'err')
    }
  }

  function handleCancelAppointment(apptId) {
    if (!window.confirm('Cancel this appointment?')) return
    setAppointments(prev => prev.map(appt => 
      (appt.id === apptId || appt.t + appt.p === apptId)
        ? { ...appt, s: 'Cancelled' }
        : appt
    ))
    toast('Appointment cancelled', 'ok')
  }

  async function handleQuickBook(e) {
    e.preventDefault()

    const selectedPatientId =
      quickBook.patientId ||
      (user?.role === 'Patient'
        ? PATS.find((patient) => matchesUser(patient.name, user?.name || ''))?.id
        : '')

    if (!selectedPatientId || !quickBook.date || !quickBook.time) {
      toast('Please fill all required fields', 'err')
      return
    }

    try {
      const payload = {
        patient_id: selectedPatientId,
        appointment_date: quickBook.date,
        appointment_time: quickBook.time,
        appointment_type: quickBook.type,
      }
      let createdAppointment
      try {
        createdAppointment = await appointmentAPI.create(payload)
      } catch (apiErr) {
        console.warn('API create appointment failed', apiErr)
      }

      const patient = PATS.find((p) => p.id === selectedPatientId)
      const newAppt = {
        t: quickBook.time,
        p: patient?.name || 'Unknown',
        d: createdAppointment?.d || 'Dr. Sarah Kimani',
        type: quickBook.type,
        s: 'Scheduled',
        id: createdAppointment?.id || Date.now(),
        patientId: selectedPatientId,
      }
      setAppointments((prev) => [...prev, newAppt])

      setQuickBook({
        patientId: user?.role === 'Patient' ? selectedPatientId : '',
        date: '',
        time: '',
        type: 'General Consultation',
      })
      toast('Appointment booked successfully', 'ok')
    } catch (err) {
      toast(err.message || 'Failed to book appointment', 'err')
    }
  }

  const getStatusBadgeClass = (status) => {
    const badges = {
      'Scheduled': 'badge bs',
      'Confirmed': 'badge bg',
      'In Progress': 'badge bc',
      'Completed': 'badge bg',
      'Cancelled': 'badge br',
      'Urgent': 'badge br',
    }
    return badges[status] || 'badge bn'
  }

  const appointmentCount = appointments.length
  const filteredAppointments = filterAppointmentsByRole(appointments)

  return (
    <div className="sec on">
      <div className="ph">
        <div>
          <h2>
            Appointments{' '}
            <span className="badge ba" style={{ fontSize: '.9rem', verticalAlign: 'middle' }}>
              <span className="bdot"></span>
              {appointmentCount}
            </span>
          </h2>
        </div>
        <div className="ph-acts">
          {canBook && (
            <button className="btn btn-primary" onClick={() => setShowQuickBook((prev) => !prev)}>
              {showQuickBook ? '− Hide Booking' : '＋ Book Appointment'}
            </button>
          )}
        </div>
      </div>

      {canBook && showQuickBook && (
        <div className="card mb-1">
          <div className="card-hd">
            <h3>{user?.role === 'Patient' ? 'Request Appointment' : 'Quick Book'}</h3>
          </div>
          <div className="card-bd">
            <form onSubmit={handleQuickBook}>
              <div className="fld-row" style={{ alignItems: 'end' }}>
                <div className="fld" style={{ margin: 0 }}>
                  <label>Patient</label>
                  <select
                    className="inp"
                    value={quickBook.patientId}
                    disabled={user?.role === 'Patient'}
                    onChange={(e) => setQuickBook({ ...quickBook, patientId: e.target.value })}
                  >
                    <option value="">Select patient…</option>
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="fld" style={{ margin: 0 }}>
                  <label>Date</label>
                  <input type="date" className="inp" value={quickBook.date} onChange={(e) => setQuickBook({ ...quickBook, date: e.target.value })} />
                </div>
                <div className="fld" style={{ margin: 0 }}>
                  <label>Time</label>
                  <input type="time" className="inp" value={quickBook.time} onChange={(e) => setQuickBook({ ...quickBook, time: e.target.value })} />
                </div>
                <div className="fld" style={{ margin: 0 }}>
                  <label>Type</label>
                  <select className="inp" value={quickBook.type} onChange={(e) => setQuickBook({ ...quickBook, type: e.target.value })}>
                    <option>General Consultation</option>
                    <option>Follow-up</option>
                    <option>Emergency</option>
                    <option>Specialist</option>
                    <option>Procedure</option>
                    <option>Lab Test</option>
                    <option>Ultrasound</option>
                    <option>X-Ray</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ flexShrink: 0 }}>
                Book
              </button>
            </form>
          </div>
        </div>
      )}

      {showBilling && selectedAppointment && (
        <div className="card mb-1">
          <div className="card-hd">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Billing - {selectedAppointment.p}</h3>
              <button className="btn btn-ghost" onClick={() => { setShowBilling(false); setSelectedAppointment(null) }}>Close</button>
            </div>
          </div>
          <div className="card-bd">
            <div className="g2">
              <div>
                <div className="fld">
                  <label>Services</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {Object.entries(appointmentPrices).map(([type, price]) => (
                      <button key={type} type="button" className="btn btn-secondary btn-sm" onClick={() => addService(type)}>
                        {type} ({fmtKsh(price)})
                      </button>
                    ))}
                  </div>
                </div>

                {billingForm.services.length > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <label>Selected Services</label>
                    {billingForm.services.map((s, idx) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-3)', borderRadius: 'var(--r-sm)', marginBottom: 6 }}>
                        <span>{s.label} x{s.quantity}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span>{fmtKsh(s.price * s.quantity)}</span>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeService(idx)}>×</button>
                        </div>
                      </div>
                    ))}
                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 8 }}>
                      <strong>Total: {fmtKsh(calculateTotal())}</strong>
                    </div>
                  </div>
                )}

                <div className="fld">
                  <label>Payment Method</label>
                  <select className="inp" value={billingForm.paymentMethod} onChange={(e) => setBillingForm({ ...billingForm, paymentMethod: e.target.value })}>
                    <option value="">Select method...</option>
                    <option value="cash">Cash</option>
                    <option value="mpesa">M-Pesa</option>
                    <option value="nhif">NHIF/SHA</option>
                    <option value="insurance">Insurance</option>
                  </select>
                </div>

                <button className="btn btn-primary btn-full" onClick={handleGenerateBill} disabled={billingForm.services.length === 0}>
                  Generate Bill
                </button>

                <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '16px 0' }} />

                <div className="fld">
                  <label>Payment Amount</label>
                  <input type="number" className="inp" placeholder="Amount" value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} />
                </div>
                <div className="fld-row">
                  <div className="fld">
                    <label>Method</label>
                    <select className="inp" value={paymentForm.method} onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}>
                      <option value="cash">Cash</option>
                      <option value="mpesa">M-Pesa</option>
                      <option value="bank">Bank</option>
                    </select>
                  </div>
                  <div className="fld">
                    <label>Ref</label>
                    <input className="inp" placeholder="Transaction ref" value={paymentForm.transactionRef} onChange={(e) => setPaymentForm({ ...paymentForm, transactionRef: e.target.value })} />
                  </div>
                </div>
                <button className="btn btn-secondary btn-full" onClick={handleRecordPayment} disabled={!paymentForm.amount}>
                  Record Payment
                </button>
              </div>

              <div>
                <h4 style={{ marginBottom: 12 }}>Billing History</h4>
                {patientBillingHistory.invoices.length === 0 && patientBillingHistory.payments.length === 0 ? (
                  <p style={{ color: 'var(--text-3)' }}>No billing history</p>
                ) : (
                  <>
                    <div style={{ marginBottom: 16 }}>
                      <strong style={{ marginBottom: 8, display: 'block' }}>Invoices</strong>
                      {patientBillingHistory.invoices.map((inv, idx) => (
                        <div key={idx} style={{ padding: '8px 12px', background: 'var(--bg-3)', borderRadius: 'var(--r-sm)', marginBottom: 4, fontSize: '.85rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>{inv.id}</span>
                            <span className={inv.balance > 0 ? 'badge br' : 'badge bg'}>{inv.status}</span>
                          </div>
                          <div style={{ color: 'var(--text-2)' }}>Total: {fmtKsh(inv.total)} · Balance: {fmtKsh(inv.balance)}</div>
                        </div>
                      ))}
                    </div>
                    <div>
                      <strong style={{ marginBottom: 8, display: 'block' }}>Payments</strong>
                      {patientBillingHistory.payments.map((pay, idx) => (
                        <div key={idx} style={{ padding: '8px 12px', background: 'var(--bg-3)', borderRadius: 'var(--r-sm)', marginBottom: 4, fontSize: '.85rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--green)' }}>{fmtKsh(pay.amount)}</span>
                            <span style={{ color: 'var(--text-3)' }}>{pay.date}</span>
                          </div>
                          <div style={{ color: 'var(--text-3)', fontSize: '.75rem' }}>{pay.method}</div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Type</th>
                <th>Status</th>
                <th>Patient Journey</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" style={{ textAlign: 'center', padding: '20px' }}>Loading appointments…</td></tr>
              ) : filteredAppointments.length === 0 ? (
                <tr><td colSpan="7" style={{ textAlign: 'center', padding: '20px' }}>No appointments scheduled</td></tr>
              ) : (
                filteredAppointments.map((appt) => (
                  <tr key={appt.id || `${appt.t}-${appt.p}`}>
                    <td><strong>{appt.t}</strong></td>
                    <td>{appt.p}</td>
                    <td>{appt.d}</td>
                    <td>{appt.type}</td>
                    <td>
                      <span className={getStatusBadgeClass(appt.s)}>
                        <span className="bdot"></span>
                        {appt.s}
                      </span>
                    </td>
                    <td>
                      <PatientJourneyStepper
                        patientName={appt.p || appt.patient_name}
                        patients={PATS}
                        compact
                      />
                    </td>
                    <td style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-ghost" style={{ fontSize: '0.85em', padding: '4px 8px' }} onClick={() => handleSelectAppointment(appt)}>
                        {canBill ? 'Bill' : 'View'}
                      </button>
                      <button className="btn btn-ghost" style={{ fontSize: '0.85em', padding: '4px 8px' }} onClick={() => handleCancelAppointment(appt.id || appt.t + appt.p)}>
                        Cancel
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}