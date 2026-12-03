import { useState } from 'react'
import { useApp } from '../context/AppContext'
import Icon from '../components/common/Icon'
import PatientJourneyStepper from '../components/common/PatientJourneyStepper'
import ReferralTrackingWidget from '../components/common/ReferralTrackingWidget'
import { paymentAPI } from '../services/api'
import PaymentReceiptModal, { createReceiptNumber } from '../components/finance/PaymentReceiptModal'
import {
  APPTS,
  DRUGS,
  FACILITIES,
  FIN_INVOICES,
  FIN_PAYMENTS,
  LAB_REQUESTS,
  LAB_RESULTS,
  MEDICAL_RECORDS,
  PRESCRIPTIONS,
  PATS,
  REFERRALS,
  NAV_BY_ROLE,
  ROLE_CFG,
  USERS,
} from '../utils/mockData'

const currency = new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
})

const openReferrals = REFERRALS.filter((item) => item.status !== 'Completed').length
const openLabRequests = LAB_REQUESTS.filter((item) => item.status !== 'Completed').length
const pendingPrescriptions = PRESCRIPTIONS.filter((item) => item.status === 'Pending').length
const activeInvoices = FIN_INVOICES.filter((item) => Number(item.balance) > 0).length
const recordedPayments = FIN_PAYMENTS
  .filter((item) => item.status === 'Completed')
  .reduce((sum, item) => sum + Number(item.amount || 0), 0)
const pendingPayments = FIN_PAYMENTS.filter((item) => item.status === 'Pending').length

const statsByRole = {
  Administrator: [
    { label: 'Active accounts', value: USERS.filter((item) => item.status === 'Active').length, note: 'Current user roster', icon: 'users', tone: 'blue' },
    { label: 'Facilities', value: FACILITIES.length, note: 'In the facility directory', icon: 'building', tone: 'teal' },
    { label: 'Open referrals', value: openReferrals, note: 'Awaiting completion', icon: 'arrowUpRight', tone: 'violet' },
    { label: 'Appointments', value: APPTS.length, note: 'In the schedule', icon: 'calendar', tone: 'amber' },
  ],
  Doctor: [
    { label: 'Patient records', value: MEDICAL_RECORDS.length, note: 'Available in this workspace', icon: 'clipboard', tone: 'blue' },
    { label: 'Appointments', value: APPTS.length, note: 'In the schedule', icon: 'calendar', tone: 'blue' },
    { label: 'Open lab requests', value: openLabRequests, note: 'Awaiting completion', icon: 'flask', tone: 'violet' },
    { label: 'Open referrals', value: openReferrals, note: 'Awaiting completion', icon: 'arrowUpRight', tone: 'amber' },
  ],
  Nurse: [
    { label: 'Patients awaiting triage', value: PATS.filter((item) => item.status === 'Active').length, note: 'In the vitals queue', icon: 'activity', tone: 'amber' },
    { label: 'Appointments', value: APPTS.length, note: 'In the schedule', icon: 'calendar', tone: 'blue' },
    { label: 'Critical patients', value: PATS.filter((item) => item.status === 'Critical').length, note: 'Require clinical attention', icon: 'activity', tone: 'violet' },
    { label: 'Registered patients', value: PATS.length, note: 'In the patient list', icon: 'users', tone: 'blue' },
  ],
  'Lab Technician': [
    { label: 'Tests in worklist', value: LAB_REQUESTS.length, note: 'Across all statuses', icon: 'flask', tone: 'violet' },
    { label: 'Open requests', value: openLabRequests, note: 'Awaiting completion', icon: 'activity', tone: 'blue' },
    { label: 'Results released', value: LAB_RESULTS.length, note: 'Available in the register', icon: 'clipboard', tone: 'teal' },
    { label: 'Urgent requests', value: LAB_REQUESTS.filter((item) => item.priority === 'Urgent').length, note: 'Marked urgent', icon: 'activity', tone: 'amber' },
  ],
  Pharmacist: [
    { label: 'Pending prescriptions', value: pendingPrescriptions, note: 'Waiting for pharmacy review', icon: 'pill', tone: 'amber' },
    { label: 'Dispensed', value: PRESCRIPTIONS.filter((item) => item.status === 'Dispensed').length, note: 'Recorded in the register', icon: 'check', tone: 'green' },
    { label: 'Low-stock items', value: DRUGS.filter((item) => item.stock <= item.reorderLevel).length, note: 'At or below reorder level', icon: 'clipboard', tone: 'amber' },
    { label: 'Inventory items', value: DRUGS.length, note: 'In the formulary', icon: 'pill', tone: 'violet' },
  ],
  'Health Records Officer': [
    { label: 'Registered patients', value: PATS.length, note: 'In the patient list', icon: 'users', tone: 'blue' },
    { label: 'Patient records', value: MEDICAL_RECORDS.length, note: 'Available in this workspace', icon: 'clipboard', tone: 'teal' },
    { label: 'Appointments', value: APPTS.length, note: 'In the schedule', icon: 'calendar', tone: 'blue' },
    { label: 'Referral links', value: openReferrals, note: 'Awaiting completion', icon: 'arrowUpRight', tone: 'amber' },
  ],
  'Finance Officer': [
    { label: 'Outstanding invoices', value: activeInvoices, note: 'With a remaining balance', icon: 'wallet', tone: 'amber' },
    { label: 'Recorded payments', value: currency.format(recordedPayments), note: 'Total in this workspace', icon: 'check', tone: 'green' },
    { label: 'Invoices', value: FIN_INVOICES.length, note: 'In the billing register', icon: 'clipboard', tone: 'blue' },
    { label: 'Pending payments', value: pendingPayments, note: 'Awaiting reconciliation', icon: 'activity', tone: 'violet' },
  ],
  Cashier: [
    { label: 'Outstanding invoices', value: activeInvoices, note: 'With a remaining balance', icon: 'wallet', tone: 'amber' },
    { label: 'Pending payments', value: pendingPayments, note: 'Awaiting reconciliation', icon: 'activity', tone: 'violet' },
    { label: 'Recorded payments', value: currency.format(recordedPayments), note: 'Total in this workspace', icon: 'check', tone: 'green' },
    { label: 'Invoices', value: FIN_INVOICES.length, note: 'In the billing register', icon: 'clipboard', tone: 'blue' },
  ],
  Patient: [
    { label: 'Appointments', value: APPTS.length, note: 'In the care schedule', icon: 'calendar', tone: 'blue' },
    { label: 'Medical records', value: MEDICAL_RECORDS.length, note: 'Available in this workspace', icon: 'clipboard', tone: 'teal' },
    { label: 'Prescriptions', value: PRESCRIPTIONS.length, note: 'In the prescription register', icon: 'pill', tone: 'violet' },
    { label: 'Lab results', value: LAB_RESULTS.length, note: 'Available in the results register', icon: 'flask', tone: 'amber' },
  ],
}

const operations = [
  {
    label: 'Laboratory',
    detail: `${openLabRequests} requests awaiting completion`,
    value: LAB_REQUESTS.length,
    icon: 'flask',
    tone: 'violet',
    section: 's-lab-requests',
  },
  {
    label: 'Pharmacy',
    detail: `${pendingPrescriptions} prescriptions pending review`,
    value: PRESCRIPTIONS.length,
    icon: 'pill',
    tone: 'amber',
    section: 's-prescriptions',
  },
  {
    label: 'Referrals',
    detail: `${openReferrals} referrals still open`,
    value: REFERRALS.length,
    icon: 'arrowUpRight',
    tone: 'blue',
    section: 's-referrals',
  },
]

const appointmentStatus = (status) => {
  if (status === 'In Progress') return { label: 'In progress', className: 'status-progress' }
  if (status === 'Urgent') return { label: 'Urgent', className: 'status-urgent' }
  if (status === 'Completed' || status === 'Confirmed') return { label: status, className: 'status-completed' }
  return { label: 'Upcoming', className: 'status-upcoming' }
}

function AnalyticsCards() {
  const departmentLoad = [
    { label: 'Triage', value: PATS.filter((item) => item.status === 'Active').length, tone: 'blue' },
    { label: 'Consult', value: APPTS.filter((item) => ['In Progress', 'Urgent'].includes(item.s)).length, tone: 'green' },
    { label: 'Laboratory', value: openLabRequests, tone: 'blue' },
    { label: 'Pharmacy', value: pendingPrescriptions, tone: 'green' },
  ]
  const maxLoad = Math.max(...departmentLoad.map((item) => item.value), 1)
  const collected = FIN_PAYMENTS
    .filter((item) => item.status === 'Completed')
    .reduce((sum, item) => sum + Number(item.amount || 0), 0)
  const pending = FIN_INVOICES.reduce((sum, item) => sum + Number(item.balance || 0), 0)
  const total = collected + pending || 1
  const collectedPercent = Math.round((collected / total) * 100)
  const methodGroups = [
    { key: 'mpesa', label: 'M-Pesa' },
    { key: 'insurance', label: 'SHA / Insurance' },
    { key: 'cash', label: 'Cash' },
  ]
  const methodAmount = (item) => {
    const method = String(item.method || item.paymentMethod || '').toLowerCase()
    if (method.includes('mpesa') || method.includes('mobile')) return 'mpesa'
    if (method.includes('insurance') || method.includes('nhif') || method.includes('sha')) return 'insurance'
    if (method.includes('cash')) return 'cash'
    return ''
  }

  return (
    <div className="analytics-grid">
      <section className="dashboard-panel analytics-panel" aria-labelledby="flow-title">
        <div className="dashboard-panel-header">
          <div>
            <h2 id="flow-title">Daily Patient Flow</h2>
            <p>Department load and current queue</p>
          </div>
          <span className="analytics-live"><span /> Live</span>
        </div>
        <div className="patient-flow-bars">
          {departmentLoad.map((item) => (
            <div className="patient-flow-row" key={item.label}>
              <span>{item.label}</span>
              <div className="patient-flow-track">
                <div
                  className={`patient-flow-bar patient-flow-${item.tone}`}
                  style={{ width: `${item.value ? Math.max(12, (item.value / maxLoad) * 100) : 0}%` }}
                />
              </div>
              <strong>{item.value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="dashboard-panel analytics-panel" aria-labelledby="collections-title">
        <div className="dashboard-panel-header">
          <div>
            <h2 id="collections-title">Collections & Billing</h2>
            <p>Collected versus pending balances</p>
          </div>
        </div>
        <div className="collections-summary">
          <div className="collections-ring" style={{ '--ring-progress': `${collectedPercent * 3.6}deg` }}>
            <div>
              <strong>{collectedPercent}%</strong>
              <span>collected</span>
            </div>
          </div>
          <div className="collections-legend">
            <div><span className="legend-dot collected" /><span>Collected</span><strong>{currency.format(collected)}</strong></div>
            <div><span className="legend-dot pending" /><span>Pending</span><strong>{currency.format(pending)}</strong></div>
          </div>
        </div>
        <div className="collections-methods">
          {methodGroups.map((group) => {
            const collectedByMethod = FIN_PAYMENTS
              .filter((item) => item.status === 'Completed' && methodAmount(item) === group.key)
              .reduce((sum, item) => sum + Number(item.amount || 0), 0)
            const pendingByMethod = FIN_INVOICES
              .filter((item) => methodAmount(item) === group.key && Number(item.balance) > 0)
              .reduce((sum, item) => sum + Number(item.balance || 0), 0)
            return (
              <div key={group.key}>
                <strong>{group.label}</strong>
                <span>Collected {currency.format(collectedByMethod)}</span>
                <span>Pending {currency.format(pendingByMethod)}</span>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export default function Dashboard() {
  const { user, setCurrentSection, toast } = useApp()
  const [triagedPatients, setTriagedPatients] = useState([])
  const [vitalsPatient, setVitalsPatient] = useState(null)
  const [vitals, setVitals] = useState({})
  const [cashierInvoice, setCashierInvoice] = useState(null)
  const [cashierInvoices, setCashierInvoices] = useState(FIN_INVOICES)
  const [cashierReceipts, setCashierReceipts] = useState(FIN_PAYMENTS)
  const [paymentMethod, setPaymentMethod] = useState('mpesa')
  const [cashierTransactionRef, setCashierTransactionRef] = useState('')
  const [paymentSubmitting, setPaymentSubmitting] = useState(false)
  const [receiptData, setReceiptData] = useState(null)
  const roleConfig = ROLE_CFG[user?.role] || {}
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const matchesCurrentUser = (name = '') => {
    const currentName = String(user?.name || '').toLowerCase().trim()
    return Boolean(currentName && String(name || '').trim().toLowerCase() === currentName)
  }
  const patientAppointments = APPTS.filter((item) => matchesCurrentUser(item.p))
  const patientRecords = MEDICAL_RECORDS.filter((item) => matchesCurrentUser(item.patientName))
  const patientPrescriptions = PRESCRIPTIONS.filter((item) => matchesCurrentUser(item.patientName))
  const patientResults = LAB_RESULTS.filter((item) => matchesCurrentUser(item.patientName))
  const stats = user?.role === 'Patient'
    ? [
      { label: 'Appointments', value: patientAppointments.length, note: 'In your care schedule', icon: 'calendar', tone: 'blue' },
      { label: 'Medical records', value: patientRecords.length, note: 'Your available records', icon: 'clipboard', tone: 'teal' },
      { label: 'Prescriptions', value: patientPrescriptions.length, note: 'Your prescription register', icon: 'pill', tone: 'violet' },
      { label: 'Lab results', value: patientResults.length, note: 'Your released results', icon: 'flask', tone: 'amber' },
    ]
    : statsByRole[user?.role] || []
  const appointments = (user?.role === 'Patient'
    ? patientAppointments
    : user?.role === 'Doctor'
      ? APPTS.filter((item) => String(item.d || '').toLowerCase().includes(String(user?.name || '').toLowerCase()))
      : APPTS
  ).slice(0, 5)
  const availableNav = NAV_BY_ROLE[user?.role]?.map((item) => item.id) || []
  const visibleOperations = user?.role === 'Patient'
    ? []
    : operations.filter((operation) => availableNav.includes(operation.section))
  const todayKey = new Date().toISOString().slice(0, 10)
  const todayCollection = cashierReceipts
    .filter((payment) => {
      if (payment.status !== 'Completed') return false
      const date = new Date(payment.date)
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === todayKey
    })
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
  const triageQueue = PATS.filter((patient) => patient.status === 'Active')

  async function handleCashierPayment() {
    if (!cashierInvoice || paymentSubmitting) return
    const invoice = cashierInvoice
    const methods = { mpesa: 'mpesa', cash: 'cash', sha: 'nhif' }
    let created
    setPaymentSubmitting(true)
    try {
      try {
        created = await paymentAPI.create({
          invoice_id: invoice.id,
          amount: Number(invoice.balance),
          method: methods[paymentMethod],
          transaction_ref: cashierTransactionRef,
          notes: 'Recorded from cashier dashboard',
        })
      } catch (error) {
        console.warn('Cashier payment API unavailable; recording in local workspace', error)
        toast('Payment API unavailable; recorded in this local workspace only', 'warn')
      }

      const payment = {
        id: created?.id || `PAY-${Date.now()}`,
        patient: invoice.patient,
        invoice: invoice.id,
        amount: Number(invoice.balance),
        method: paymentMethod === 'mpesa' ? 'Mobile Money' : paymentMethod === 'sha' ? 'Insurance' : 'Cash',
        transactionRef: cashierTransactionRef,
        status: 'Completed',
        date: new Date().toISOString(),
      }
      payment.receiptNumber = createReceiptNumber(payment.id, payment.date)
      setCashierReceipts((items) => [payment, ...items])
      const paidInvoice = { ...invoice, balance: 0, status: 'Paid' }
      setCashierInvoices((items) => items.map((item) => item.id === invoice.id ? paidInvoice : item))
      setReceiptData({
        payment,
        invoice: paidInvoice,
        patient: PATS.find((item) => item.name === invoice.patient),
      })
      setCashierTransactionRef('')
      setCashierInvoice(null)
      toast(`Payment of ${currency.format(payment.amount)} recorded`, 'ok')
    } catch (error) {
      toast(error.message || 'Failed to record payment', 'err')
    } finally {
      setPaymentSubmitting(false)
    }
  }

  function openCashierReceipt(payment) {
    const invoice = cashierInvoices.find((item) => item.id === payment.invoice)
    setReceiptData({
      payment,
      invoice,
      patient: PATS.find((item) => item.name === payment.patient),
    })
  }

  return (
    <section className="dashboard-page" aria-labelledby="dashboard-title">
      <header className="dashboard-heading">
        <div>
          <div className="dashboard-eyebrow">{user?.role || 'Care team'} workspace</div>
          <h1 id="dashboard-title">
            {greeting}, {roleConfig.pfx ? `${roleConfig.pfx} ` : ''}{user?.name}
          </h1>
          <p>Here is the latest overview of care activity in your workspace.</p>
        </div>
        {user?.role === 'Administrator' && (
          <span
            className="gov-ready-badge"
            title="Demo readiness only; live government endpoints are not contacted."
          >
            <Icon name="check" size={15} />
            HIE &amp; SHA Interoperability Ready
          </span>
        )}
      </header>

      <div className="dashboard-tabs">
        <span className="dashboard-tab active" aria-current="page">
          Overview
        </span>
      </div>

      <section className="dashboard-stats" aria-label="Key metrics">
        {stats.map((stat) => (
          <article className="dashboard-stat" key={stat.label}>
            <div className="dashboard-stat-top">
              <span className={`dashboard-icon tone-${stat.tone}`}>
                <Icon name={stat.icon} size={19} />
              </span>
              <span className="dashboard-stat-label">{stat.label}</span>
            </div>
            <div className="dashboard-stat-value">{stat.value}</div>
            <p className="dashboard-stat-note">{stat.note}</p>
          </article>
        ))}
      </section>

      {['Administrator', 'Doctor', 'Nurse'].includes(user?.role) && (
        <PatientJourneyStepper patients={PATS} showAll />
      )}
      {user?.role === 'Patient' && (
        <PatientJourneyStepper
          patients={PATS.filter((patient) => matchesCurrentUser(patient.name))}
          patientName={user?.name}
          locked
        />
      )}

      {['Doctor', 'Health Records Officer', 'Administrator'].includes(user?.role) && (
        <ReferralTrackingWidget referrals={REFERRALS} compact />
      )}

      {user?.role === 'Nurse' && (
        <div className="role-layout-grid">
          <section className="dashboard-panel" aria-labelledby="triage-title">
            <div className="dashboard-panel-header">
              <div>
                <h2 id="triage-title">Active Triage & Vitals Queue</h2>
                <p>Patients waiting for initial assessment</p>
              </div>
              <span className="badge ba">{triageQueue.filter((patient) => !triagedPatients.includes(patient.id)).length} waiting</span>
            </div>
            <div className="triage-list">
              {triageQueue.slice(0, 4).map((patient) => {
                const triaged = triagedPatients.includes(patient.id)
                return (
                  <div className="triage-row" key={patient.id}>
                    <div>
                      <strong>{patient.name}</strong>
                      <span>{patient.cond} · {patient.age}/{patient.sex}</span>
                      {vitals[patient.id] && (
                        <small className="vitals-recorded">
                          BP {vitals[patient.id].bloodPressure} · Pulse {vitals[patient.id].pulse} · Temp {vitals[patient.id].temperature}°C
                        </small>
                      )}
                    </div>
                    <button
                      type="button"
                      className={triaged ? 'btn btn-green btn-sm' : 'btn btn-primary btn-sm'}
                      onClick={() => setVitalsPatient(vitalsPatient === patient.id ? null : patient.id)}
                    >
                      {triaged ? '✓ Vitals Recorded' : 'Record Vitals / Mark Triaged'}
                    </button>
                  </div>
                )
              })}
              {vitalsPatient && (
                <form
                  className="vitals-form"
                  onSubmit={(event) => {
                    event.preventDefault()
                    const formData = new FormData(event.currentTarget)
                    setVitals((current) => ({
                      ...current,
                      [vitalsPatient]: Object.fromEntries(formData.entries()),
                    }))
                    setTriagedPatients((items) =>
                      items.includes(vitalsPatient) ? items : [...items, vitalsPatient],
                    )
                    setVitalsPatient(null)
                    toast('Vitals recorded in this session and patient marked triaged', 'ok')
                  }}
                >
                  <strong>Record vitals · {PATS.find((patient) => patient.id === vitalsPatient)?.name}</strong>
                  <div className="vitals-fields">
                    <label>Blood pressure<input className="inp" name="bloodPressure" placeholder="120/80" required /></label>
                    <label>Pulse (bpm)<input className="inp" name="pulse" type="number" min="1" required /></label>
                    <label>Temperature (°C)<input className="inp" name="temperature" type="number" step="0.1" min="30" max="45" required /></label>
                    <button type="submit" className="btn btn-primary btn-sm">Save vitals</button>
                  </div>
                </form>
              )}
            </div>
          </section>

          <section className="dashboard-panel">
            <div className="dashboard-panel-header">
              <div>
                <h2>Upcoming Appointments</h2>
                <p>Next patients due for assessment</p>
              </div>
              <button type="button" className="dashboard-link" onClick={() => setCurrentSection('s-appts')}>
                View all
              </button>
            </div>
            <div className="nurse-shortcuts">
              <button type="button" onClick={() => setCurrentSection('s-patients')}><Icon name="users" size={18} /> Patients</button>
              <button type="button" onClick={() => setCurrentSection('s-appts')}><Icon name="calendar" size={18} /> Appointments</button>
            </div>
            <div className="schedule-list">{appointments.slice(0, 3).map((appointment) => (
              <div className="schedule-row" key={appointment.id}>
                <span className="schedule-time">{appointment.t}</span>
                <span><span className="schedule-person">{appointment.p}</span><span className="schedule-detail">{appointment.type}</span></span>
              </div>
            ))}</div>
          </section>
        </div>
      )}

      {user?.role === 'Cashier' && (
        <div className="role-layout-grid">
          <section className="dashboard-panel" aria-labelledby="settlement-title">
            <div className="dashboard-panel-header">
              <div>
                <h2 id="settlement-title">Pending Invoices Ready for Settlement</h2>
                <p>Cash desk queue</p>
              </div>
              <span className="cashier-total">{currency.format(cashierInvoices.reduce((sum, item) => sum + Number(item.balance || 0), 0))}</span>
            </div>
            <div className="invoice-queue">
              {cashierInvoices.filter((item) => Number(item.balance) > 0).map((invoice) => (
                <div className="invoice-row" key={invoice.id}>
                  <div><strong>{invoice.patient}</strong><span>{invoice.service} · {invoice.id}</span></div>
                  <strong>{currency.format(invoice.balance)}</strong>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setCashierInvoice(invoice)}>
                    Collect Payment
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="dashboard-panel">
            <div className="dashboard-panel-header">
              <div>
                <h2>Today's Collection</h2>
                <p>Completed receipts</p>
              </div>
              <strong className="cashier-total">{currency.format(todayCollection)}</strong>
            </div>
            <div className="cashier-receipts">
              {cashierReceipts.filter((item) => String(item.status).toLowerCase() === 'completed').slice(0, 5).map((payment) => (
                <div className="receipt-row" key={payment.id}>
                  <span>{payment.patient}<small>{payment.method}</small></span>
                  <strong>{currency.format(payment.amount)}</strong>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => openCashierReceipt(payment)}>
                    Receipt
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {cashierInvoice && (
        <div className="payment-modal-backdrop" role="presentation" onMouseDown={() => setCashierInvoice(null)}>
          <div className="payment-modal" role="dialog" aria-modal="true" aria-labelledby="payment-modal-title" onMouseDown={(event) => event.stopPropagation()}>
            <div className="dashboard-panel-header">
              <div>
                <h2 id="payment-modal-title">Collect Payment</h2>
                <p>{cashierInvoice.patient} · {cashierInvoice.id}</p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCashierInvoice(null)}>Close</button>
            </div>
            <div className="payment-modal-body">
              <div className="payment-amount">{currency.format(cashierInvoice.balance)}</div>
              <div className="payment-methods">
                {[
                  { id: 'mpesa', label: 'M-Pesa' },
                  { id: 'cash', label: 'Cash' },
                  { id: 'sha', label: 'SHA / Insurance' },
                ].map((method) => (
                  <button
                    type="button"
                    key={method.id}
                    className={paymentMethod === method.id ? 'active' : ''}
                    onClick={() => setPaymentMethod(method.id)}
                  >
                    {method.label}
                  </button>
                ))}
              </div>
              <label className="receipt-reference-field">
                Transaction reference <span>(optional)</span>
                <input
                  className="inp"
                  value={cashierTransactionRef}
                  onChange={(event) => setCashierTransactionRef(event.target.value)}
                  placeholder="M-Pesa or bank reference"
                />
              </label>
              <button type="button" className="btn btn-primary btn-full" onClick={handleCashierPayment} disabled={paymentSubmitting}>
                {paymentSubmitting ? 'Recording payment…' : `Confirm ${paymentMethod === 'sha' ? 'SHA / Insurance' : paymentMethod === 'mpesa' ? 'M-Pesa' : 'Cash'} Payment`}
              </button>
            </div>
          </div>
        </div>
      )}

      {user?.role === 'Finance Officer' && (
        <div className="role-layout-grid">
          <section className="dashboard-panel">
            <div className="dashboard-panel-header">
              <div><h2>Revenue Reconciliation</h2><p>Invoice and collection position</p></div>
              <button type="button" className="dashboard-link" onClick={() => setCurrentSection('s-finance-reports')}>Open reports</button>
            </div>
            <div className="reconciliation-summary">
              {[
                ['Invoiced', FIN_INVOICES.reduce((sum, item) => sum + Number(item.total || 0), 0), 'blue'],
                ['Collected', recordedPayments, 'green'],
                ['Outstanding', FIN_INVOICES.reduce((sum, item) => sum + Number(item.balance || 0), 0), 'amber'],
              ].map(([label, value, tone]) => (
                <div key={label}><span>{label}</span><strong className={`reconciliation-${tone}`}>{currency.format(value)}</strong></div>
              ))}
            </div>
          </section>
          <section className="dashboard-panel">
            <div className="dashboard-panel-header"><div><h2>Payment Method Breakdown</h2><p>Completed settlements</p></div></div>
            <div className="payment-breakdown">
              {['Insurance', 'Mobile Money', 'Cash'].map((method) => {
                const value = FIN_PAYMENTS
                  .filter((item) => item.status === 'Completed' && (method === 'Mobile Money' ? item.method === 'Mobile Money' : item.method === method))
                  .reduce((sum, item) => sum + Number(item.amount || 0), 0)
                return (
                  <div key={method}>
                    <span>{method}</span>
                    <div><i style={{ width: `${value ? Math.max(18, (value / Math.max(recordedPayments, 1)) * 100) : 0}%` }} /></div>
                    <strong>{currency.format(value)}</strong>
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      )}

      {['Administrator', 'Finance Officer', 'Cashier'].includes(user?.role) && <AnalyticsCards />}

      {['Administrator', 'Doctor', 'Health Records Officer', 'Patient'].includes(user?.role) && <div className="dashboard-content">
        <section className="dashboard-panel" aria-labelledby="schedule-title">
          <div className="dashboard-panel-header">
            <div>
              <h2 id="schedule-title">Appointment schedule</h2>
              <p>Upcoming visits and active consultations</p>
            </div>
            <button
              type="button"
              className="dashboard-link"
              onClick={() => setCurrentSection('s-appts')}
            >
              View schedule <Icon name="chevronRight" size={15} />
            </button>
          </div>
          <div className="schedule-list">
            {appointments.map((appointment) => {
              const status = appointmentStatus(appointment.s)
              return (
                <button
                  type="button"
                  className="schedule-row"
                  key={appointment.id}
                  onClick={() => setCurrentSection('s-appts')}
                  aria-label={`${appointment.t}, ${appointment.p}, ${appointment.type}, ${status.label}`}
                >
                  <span className="schedule-time">{appointment.t}</span>
                  <span>
                    <span className="schedule-person">{appointment.p}</span>
                    <span className="schedule-detail">{appointment.type} · {appointment.d}</span>
                  </span>
                  <span className={`schedule-status ${status.className}`}>{status.label}</span>
                </button>
              )
            })}
            {appointments.length === 0 && (
              <p className="schedule-empty">No appointments are currently listed.</p>
            )}
          </div>
        </section>

        {visibleOperations.length > 0 && <section className="dashboard-panel" aria-labelledby="operations-title">
          <div className="dashboard-panel-header">
            <div>
              <h2 id="operations-title">Care operations</h2>
              <p>Current activity by department</p>
            </div>
          </div>
          <div className="ops-list">
            {visibleOperations.map((operation) => (
              <button
                type="button"
                className="ops-row"
                key={operation.label}
                onClick={() => setCurrentSection(operation.section)}
                aria-label={`Open ${operation.label}: ${operation.detail}`}
              >
                <span className={`dashboard-icon tone-${operation.tone}`}>
                  <Icon name={operation.icon} size={18} />
                </span>
                <span className="ops-copy">
                  <span className="ops-title">{operation.label}</span>
                  <span className="ops-detail">{operation.detail}</span>
                </span>
                <span className="ops-value">{operation.value}</span>
              </button>
            ))}
          </div>
        </section>}
      </div>}
      {receiptData && (
        <PaymentReceiptModal
          {...receiptData}
          user={user}
          onClose={() => setReceiptData(null)}
        />
      )}
    </section>
  )
}
