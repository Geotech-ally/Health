import React, { useState } from 'react'
import { useApp } from '../context/AppContext'

import Sidebar from '../components/common/Sidebar'
import Topbar from '../components/common/Topbar'
import ErrorBoundary from '../components/common/ErrorBoundary'
import AdminOperationsPage from './AdminOperationsPage'
import AppointmentsPage from './AppointmentsPage'
import Dashboard from './Dashboard'
import FinancePage from './FinancePage'
import LabPage from './LabPage'
import MedicalRecordsPage from './MedicalRecordsPage'
import PatientsPage from './PatientsPage'
import PrescriptionsPage from './PrescriptionsPage'
import ReferralsPage from './ReferralsPage'
import UserManagementPage from './UserManagementPage'
import { NAV_BY_ROLE } from '../utils/mockData'

export default function AppPage() {
  const { user, currentSection, setCurrentSection } = useApp()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const isAdmin = user?.role === 'Administrator'
  const allowedSections = NAV_BY_ROLE[user?.role]?.map((item) => item.id) || []
  const hasSectionAccess = allowedSections.includes(currentSection)
    || (currentSection === 's-finance-reports' && user?.role === 'Finance Officer')

  const renderAdminOnly = (component, label) =>
    isAdmin ? (
      component
    ) : (
      <div className="sec on" style={{ padding: '30px', textAlign: 'center' }}>
        <h2>Access Denied</h2>
        <p>You do not have permission to view {label}.</p>
      </div>
    )

  return (
    <div id="pg-app">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        currentSection={currentSection}
        onNavClick={(section) => {
          setCurrentSection(section)
          setSidebarOpen(false)
        }}
      />

      <div className="app-body">
        <Topbar
          user={user}
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
          onSearch={(query) => {
            // Implement search
            console.log('Search:', query)
          }}
        />

        <main className="main app-main">
          <ErrorBoundary>
            {!hasSectionAccess ? (
              <div className="sec on access-denied" role="alert">
                <h2>Access Denied</h2>
                <p>Your authenticated role does not have permission to view this section.</p>
              </div>
            ) : (
              <>
                {currentSection === 's-dashboard' && <Dashboard />}
                {currentSection === 's-patients' && <PatientsPage />}
                {currentSection === 's-records' && <MedicalRecordsPage />}
                {currentSection === 's-appts' && <AppointmentsPage />}
                {currentSection === 's-prescriptions' && <PrescriptionsPage />}
                {currentSection === 's-lab-requests' && <LabPage defaultView="requests" />}
                {currentSection === 's-lab-results' && <LabPage defaultView="results" />}
                {currentSection === 's-referrals' && <ReferralsPage />}
                {currentSection === 's-finance' && <FinancePage />}
                {currentSection === 's-finance-reports' && <FinancePage defaultView="reports" />}
                {currentSection === 's-users' && renderAdminOnly(<UserManagementPage />, 'User Management')}
                {currentSection === 's-admin' && renderAdminOnly(<AdminOperationsPage />, 'the Admin Centre')}
              </>
            )}
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}
