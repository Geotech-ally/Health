import React from 'react'

import { useApp } from '../../context/AppContext'
import { getInitials } from '../../utils/helpers'
import { NAV_BY_ROLE, ROLE_CFG } from '../../utils/mockData'
import Icon from './Icon'

export default function Sidebar({
  open = false,
  onClose,
  currentSection,
  onNavClick,
}) {
  const { user, setUser, setToken } = useApp()

  if (!user) return null

  const navItems = NAV_BY_ROLE[user.role] || []
  const cfg = ROLE_CFG[user.role] || {}
  const initials = getInitials(user.name)

  const handleLogout = () => {
    setUser(null)
    setToken(null)
  }

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="sb-overlay on"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <nav
        className="sidebar"
        style={open ? { transform: 'translateX(0)' } : {}}
        aria-label="Main navigation"
      >
        {/* Brand */}
        <div className="sb-brand">
          <div className="sb-logo"><Icon name="cross" size={18} /></div>
          <div className="sb-brand-name">
            Nexa<span>Care</span>
          </div>
        </div>

        {/* User Info */}
        <div className="sb-user">
          <div className="sb-av">
            {initials}
          </div>
          <div>
            <div className="sb-uname">
              {cfg.pfx ? cfg.pfx + ' ' : ''}{user.name}
            </div>
            <div className="sb-urole">{user.role}</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="sb-nav">
          {navItems.map((item) => (
            <div key={item.id}>
              <button
                type="button"
                className={`nav-item ${
                  currentSection === item.id ? 'active' : ''
                }`}
                onClick={() => onNavClick(item.id)}
                aria-current={currentSection === item.id ? 'page' : undefined}
              >
                <span className="ni"><Icon name={item.i} size={17} /></span>
                <span>{item.l}</span>
                {item.badge ? <span className="nbadge">{item.badge}</span> : null}
              </button>
            </div>
          ))}
        </nav>

        <div className="sb-assistance">
          <div className="sb-assistance-icon"><Icon name="circleHelp" size={18} /></div>
          <div>
            <strong>Need assistance?</strong>
            <p>Contact your hospital administrator for support.</p>
          </div>
        </div>

        <div className="sb-secure">
          <span className="sb-secure-icon"><Icon name="lock" size={17} /></span>
          <span>
            <strong>NexaCare Clinical Security • RBAC Active</strong>
            <small>Patient data stays protected</small>
          </span>
        </div>

        {/* Footer */}
        <div className="sb-footer">
          <button
            className="sb-out"
            onClick={handleLogout}
            type="button"
          >
            <Icon name="logOut" size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </nav>
    </>
  )
}
