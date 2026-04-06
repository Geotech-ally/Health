import React, { useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'
import { ROLE_CFG } from '../utils/mockData'

export default function Dashboard() {
  const { user } = useApp()
  const [stats, setStats] = useState([
    {
      label: 'Active Patients',
      value: '1,284',
      icon: '👥',
      color: 'sc-cyan',
    },
    {
      label: 'Appointments',
      value: '24',
      icon: '📅',
      color: 'sc-sky',
    },
    {
      label: 'Pending Requests',
      value: '8',
      icon: '📋',
      color: 'sc-amber',
    },
    {
      label: 'Revenue (Today)',
      value: 'KSh 145K',
      icon: '💰',
      color: 'sc-green',
    },
  ])

  const cfg = ROLE_CFG[user?.role] || ROLE_CFG.Doctor
  const hour = new Date().getHours()
  const greeting =
    hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'

  return (
    <>
      <div className="ph">
        <div>
          <h2>
            Good {greeting},{' '}
            <span>{cfg.pfx ? cfg.pfx + ' ' : ''}{user?.name}</span>
          </h2>
          <p>Here's what's happening in your hospital today.</p>
        </div>
      </div>

      <div className="stats-grid">
        {stats.map((stat, idx) => (
          <div key={idx} className={`stat-card ${stat.color}`}>
            <div className={`s-ico si-${stat.color.split('-')[1]}`}>
              {stat.icon}
            </div>
            <div className="s-val">{stat.value}</div>
            <div className="s-lbl">{stat.label}</div>
            <div className="s-chg neu">· View all</div>
          </div>
        ))}
      </div>

      <div className="g2">
        <div className="card">
          <div className="card-hd">
            <h3>Recent Activity</h3>
          </div>
          <div className="card-bd">
            <p
              style={{
                color: 'var(--text-2)',
                fontSize: '0.84rem',
                textAlign: 'center',
                padding: '20px',
              }}
            >
              Dashboard under construction - more features coming soon!
            </p>
          </div>
        </div>

        <div className="card">
          <div className="card-hd">
            <h3>Quick Actions</h3>
          </div>
          <div className="card-bd">
            <p
              style={{
                color: 'var(--text-2)',
                fontSize: '0.84rem',
                textAlign: 'center',
                padding: '20px',
              }}
            >
              Quick action buttons will appear here
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
