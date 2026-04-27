import React, { useState } from 'react'

import { getInitials } from '../../utils/helpers'
import { ROLE_CFG } from '../../utils/mockData'

export default function Topbar({
  user,
  onMenuClick,
  onSearch,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const cfg = ROLE_CFG[user?.role] || {}
  const initials = getInitials(user?.name)

  const handleSearch = (e) => {
    const query = e.target.value
    setSearchQuery(query)
    onSearch?.(query)
  }

  return (
    <div className="topbar">
      <button
        className="tb-ham"
        onClick={onMenuClick}
        title="Toggle menu"
      >
        ☰
      </button>

      <div className="tb-title">
        NexaCare <span>Portal</span>
      </div>

      <div className="tb-search">
        <span className="si">🔍</span>
        <input
          type="text"
          placeholder="Search..."
          value={searchQuery}
          onChange={handleSearch}
        />
      </div>

      <div className="tb-actions">
        <button className="tb-btn" title="Notifications">
          🔔
          <span className="tb-dot" />
        </button>
        <div
          className="tb-av"
          style={{ background: cfg.col }}
          title={user?.name}
        >
          {initials}
        </div>
      </div>
    </div>
  )
}
