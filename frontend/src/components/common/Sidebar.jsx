import React from 'react'

import { useApp } from '../../context/AppContext'
import { getInitials } from '../../utils/helpers'
import { NAV_BY_ROLE, ROLE_CFG } from '../../utils/mockData'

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
      >
        {/* Brand */}
        <div className="sb-brand">
          <div className="sb-logo">⚕️</div>
          <div className="sb-brand-name">
            Nexa<span>Care</span>
          </div>
        </div>

        {/* User Info */}
        <div className="sb-user">
          <div className="sb-av" style={{ background: cfg.col }}>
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
              <div
                className={`nav-item ${
                  currentSection === item.id ? 'active' : ''
                }`}
                onClick={() => onNavClick(item.id)}
              >
                <span className="ni">{item.i}</span>
                <span>{item.l}</span>
              </div>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="sb-footer">
          <button
            className="sb-out"
            onClick={handleLogout}
          >
            <span>🚪</span>
            <span>Sign Out</span>
          </button>
        </div>
      </nav>
    </>
  )
}
