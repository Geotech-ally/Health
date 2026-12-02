import React, { useState } from 'react'

import { getInitials } from '../../utils/helpers'
import { useApp } from '../../context/AppContext'
import Icon from './Icon'
import ThemeToggle from './ThemeToggle'

const sectionTitles = {
  's-dashboard': 'Dashboard',
  's-patients': 'Patients',
  's-records': 'Medical records',
  's-appts': 'Appointments',
  's-prescriptions': 'Prescriptions',
  's-lab-requests': 'Laboratory',
  's-lab-results': 'Lab results',
  's-referrals': 'Referrals',
  's-finance': 'Finance',
  's-users': 'User accounts',
  's-admin': 'Admin centre',
}

const getShiftLabel = (hour) => {
  if (hour >= 7 && hour < 19) return 'Day shift · 07:00–19:00'
  return 'Night shift · 19:00–07:00'
}

export default function Topbar({
  user,
  onMenuClick,
  onSearch,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const { currentSection } = useApp()
  const initials = getInitials(user?.name)
  const facilityLevel = user?.facility_level || user?.facilityLevel || user?.facility?.level
    || user?.facility?.facility_level
  const facilityLabel = typeof facilityLevel === 'number'
    ? `Level ${facilityLevel} Facility`
    : !facilityLevel
      ? 'Facility level not assigned'
      : /^Level\s+\d+$/i.test(String(facilityLevel))
        ? `${facilityLevel} Facility`
        : String(facilityLevel)
  const now = new Date()
  const dateLabel = new Intl.DateTimeFormat('en-KE', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(now)

  const handleSearch = (e) => {
    const query = e.target.value
    setSearchQuery(query)
    onSearch?.(query)
  }

  return (
    <header className="topbar">
      <button
        className="tb-ham"
        onClick={onMenuClick}
        title="Toggle menu"
        aria-label="Toggle navigation"
        type="button"
      >
        <Icon name="menu" size={18} />
      </button>

      <div className="tb-title">
        {sectionTitles[currentSection] || 'Care workspace'}
      </div>

      <label className="tb-search">
        <span className="si"><Icon name="search" size={16} /></span>
        <input
          type="text"
          aria-label="Search workspace"
          placeholder="Search patients, records..."
          value={searchQuery}
          onChange={handleSearch}
        />
      </label>

      <div className="tb-date" aria-label={`${dateLabel}, ${getShiftLabel(now.getHours())}`}>
        <span>{dateLabel}</span>
        <small>{getShiftLabel(now.getHours())}</small>
      </div>

      <div className="tb-actions">
        <ThemeToggle />
        {user && (
          <div className="security-identity-pill" aria-label={`${user.name}, Role: ${user.role}, ${facilityLabel}, RBAC active`}>
            <Icon name="shield" size={16} />
            <span className="security-identity-user">{user.name}</span>
            <span>Role: <strong>{user.role}</strong></span>
            <span>{facilityLabel}</span>
            <strong className="rbac-active">RBAC Active</strong>
          </div>
        )}
        <button className="tb-btn" title="Notifications" aria-label="Notifications" type="button">
          <Icon name="bell" size={17} />
          <span className="tb-dot" />
        </button>
        <div className="tb-profile" title={user?.name}>
          <div className="tb-av">{initials}</div>
          <div className="tb-profile-copy">
            <span className="tb-profile-name">{user?.name}</span>
            <span className="tb-profile-role">{user?.role}</span>
          </div>
        </div>
      </div>
    </header>
  )
}
