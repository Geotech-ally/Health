import { useApp } from '../context/AppContext'
import {
  APPTS,
  DRUGS,
  FACILITIES,
  LAB_REQUESTS,
  LAB_RESULTS,
  MEDICAL_RECORDS,
  PRESCRIPTIONS,
  REFERRALS,
  ROLE_CFG,
  USERS,
} from '../utils/mockData'

const actionMap = {
  Doctor: [
    { label: 'Open Records', section: 's-records' },
    { label: 'Request Labs', section: 's-lab-requests' },
    { label: 'Create Referral', section: 's-referrals' },
  ],
  'Health Records Officer': [
    { label: 'Register Patients', section: 's-patients' },
    { label: 'Manage Records', section: 's-records' },
    { label: 'Link Referrals', section: 's-referrals' },
  ],
  'Lab Technician': [
    { label: 'Open Worklist', section: 's-lab-requests' },
    { label: 'Release Results', section: 's-lab-results' },
  ],
  Pharmacist: [
    { label: 'Pending Scripts', section: 's-prescriptions' },
    { label: 'Manage Inventory', section: 's-prescriptions' },
  ],
  Administrator: [
    { label: 'User Accounts', section: 's-users' },
    { label: 'Facilities', section: 's-admin' },
    { label: 'Referral Monitor', section: 's-referrals' },
  ],
  Patient: [
    { label: 'My Records', section: 's-records' },
    { label: 'Lab Results', section: 's-lab-results' },
    { label: 'Track Referral', section: 's-referrals' },
  ],
}

export default function Dashboard() {
  const { user, setCurrentSection } = useApp()
  const cfg = ROLE_CFG[user?.role] || ROLE_CFG.Doctor
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'

  const statsByRole = {
    Doctor: [
      { label: 'Patient Records', value: MEDICAL_RECORDS.length, icon: '🧾', color: 'sc-cyan' },
      { label: 'Today Appointments', value: APPTS.length, icon: '📅', color: 'sc-sky' },
      { label: 'Pending Labs', value: LAB_REQUESTS.filter((item) => item.status !== 'Completed').length, icon: '🧪', color: 'sc-amber' },
      { label: 'Open Referrals', value: REFERRALS.filter((item) => item.status !== 'Completed').length, icon: '↗', color: 'sc-violet' },
    ],
    'Health Records Officer': [
      { label: 'Registered Patients', value: MEDICAL_RECORDS.length, icon: '👥', color: 'sc-cyan' },
      { label: 'Patient Files', value: MEDICAL_RECORDS.length, icon: '🗂', color: 'sc-sky' },
      { label: 'Appointments', value: APPTS.length, icon: '📅', color: 'sc-amber' },
      { label: 'Referral Links', value: REFERRALS.length, icon: '↗', color: 'sc-violet' },
    ],
    'Lab Technician': [
      { label: 'Pending Tests', value: LAB_REQUESTS.filter((item) => item.status === 'Pending').length, icon: '🧪', color: 'sc-cyan' },
      { label: 'Processing', value: LAB_REQUESTS.filter((item) => item.status === 'Processing').length, icon: '⏳', color: 'sc-sky' },
      { label: 'Released Results', value: LAB_RESULTS.length, icon: '📄', color: 'sc-green' },
      { label: 'Critical Flags', value: LAB_RESULTS.filter((item) => item.flag === 'critical').length, icon: '🚨', color: 'sc-red' },
    ],
    Pharmacist: [
      { label: 'Pending Scripts', value: PRESCRIPTIONS.filter((item) => item.status === 'Pending').length, icon: '💊', color: 'sc-cyan' },
      { label: 'Dispensed', value: PRESCRIPTIONS.filter((item) => item.status === 'Dispensed').length, icon: '✅', color: 'sc-green' },
      { label: 'Low Stock', value: DRUGS.filter((item) => item.stock <= item.reorderLevel).length, icon: '📦', color: 'sc-amber' },
      { label: 'Inventory Lines', value: DRUGS.length, icon: '🏷', color: 'sc-violet' },
    ],
    Administrator: [
      { label: 'Active Users', value: USERS.filter((item) => item.status === 'Active').length, icon: '🛡', color: 'sc-cyan' },
      { label: 'Facilities', value: FACILITIES.length, icon: '🏥', color: 'sc-sky' },
      { label: 'Open Referrals', value: REFERRALS.filter((item) => item.status !== 'Completed').length, icon: '↗', color: 'sc-amber' },
      { label: 'Care Modules', value: 6, icon: '⚙️', color: 'sc-violet' },
    ],
    Patient: [
      { label: 'Appointments', value: 2, icon: '📅', color: 'sc-cyan' },
      { label: 'Prescriptions', value: 2, icon: '💊', color: 'sc-green' },
      { label: 'Lab Results', value: 1, icon: '🧪', color: 'sc-sky' },
      { label: 'Referrals', value: 1, icon: '↗', color: 'sc-violet' },
    ],
  }

  const activityByRole = {
    Doctor: [
      'Mary Njeri referral accepted by Kenya Cardiac Centre.',
      'Two pending lab requests still need results release.',
      'Alice Wanjiku is due for hypertension review.',
    ],
    'Health Records Officer': [
      'New patient files can now be linked directly to referrals.',
      'Document uploads support record retrieval and specialist handover.',
      'Today’s appointment register is available for desk coordination.',
    ],
    'Lab Technician': [
      'Critical troponin result was released for Mary Njeri.',
      'HbA1c worklist remains active for diabetic review follow-up.',
      'Pending tests should be cleared before referral transfers today.',
    ],
    Pharmacist: [
      'Amlodipine remains above reorder level after this morning’s dispensing.',
      'Three pending prescriptions are waiting for pharmacy action.',
      'Medication history is visible to patients after dispensing.',
    ],
    Administrator: [
      'Referral network coverage is active across four facilities.',
      'User accounts can be managed centrally from the admin centre.',
      'Backup and security checks should be reviewed after major role changes.',
    ],
    Patient: [
      'Your latest records, prescriptions, and referral updates are in one place.',
      'Lab results become visible here immediately after release.',
      'Use the referral page to track receiving-facility progress.',
    ],
  }

  const stats = statsByRole[user?.role] || statsByRole.Doctor
  const actions = actionMap[user?.role] || actionMap.Doctor
  const activity = activityByRole[user?.role] || activityByRole.Doctor

  return (
    <>
      <div className="ph">
        <div>
          <h2>
            Good {greeting}, <span>{cfg.pfx ? `${cfg.pfx} ` : ''}{user?.name}</span>
          </h2>
          <p>Your workspace is organized around the role workflows in this HMS.</p>
        </div>
      </div>

      <div className="stats-grid">
        {stats.map((stat) => (
          <div key={stat.label} className={`stat-card ${stat.color}`}>
            <div className={`s-ico si-${stat.color.split('-')[1]}`}>{stat.icon}</div>
            <div className="s-val">{stat.value}</div>
            <div className="s-lbl">{stat.label}</div>
            <div className="s-chg neu">Live view with local fallback</div>
          </div>
        ))}
      </div>

      <div className="g2">
        <div className="card">
          <div className="card-hd">
            <h3>Recent Activity</h3>
          </div>
          <div className="card-bd">
            <div style={{ display: 'grid', gap: 12 }}>
              {activity.map((entry) => (
                <div
                  key={entry}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-sm)',
                    padding: 12,
                    background: 'var(--bg-3)',
                    color: 'var(--text-2)',
                  }}
                >
                  {entry}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-hd">
            <h3>Quick Actions</h3>
          </div>
          <div className="card-bd">
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {actions.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setCurrentSection(action.section)}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
