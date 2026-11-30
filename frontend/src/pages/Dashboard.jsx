import { useApp } from '../context/AppContext'
import Icon from '../components/common/Icon'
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
const recordedPayments = FIN_PAYMENTS.reduce((sum, item) => sum + Number(item.amount || 0), 0)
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
    { label: 'Registered patients', value: PATS.length, note: 'In the patient list', icon: 'users', tone: 'blue' },
    { label: 'Appointments', value: APPTS.length, note: 'In the schedule', icon: 'calendar', tone: 'blue' },
    { label: 'Open lab requests', value: openLabRequests, note: 'Awaiting completion', icon: 'flask', tone: 'violet' },
    { label: 'Patient records', value: MEDICAL_RECORDS.length, note: 'Available in this workspace', icon: 'clipboard', tone: 'amber' },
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

export default function Dashboard() {
  const { user, setCurrentSection } = useApp()
  const roleConfig = ROLE_CFG[user?.role] || {}
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const stats = statsByRole[user?.role] || statsByRole.Doctor
  const appointments = APPTS.slice(0, 5)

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

      <div className="dashboard-content">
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

        <section className="dashboard-panel" aria-labelledby="operations-title">
          <div className="dashboard-panel-header">
            <div>
              <h2 id="operations-title">Care operations</h2>
              <p>Current activity by department</p>
            </div>
          </div>
          <div className="ops-list">
            {operations.map((operation) => (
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
        </section>
      </div>
    </section>
  )
}
