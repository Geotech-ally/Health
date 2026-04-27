import React from 'react'

export default function Toast({ notifications = [] }) {
  const getIcon = (type) => {
    switch (type) {
      case 'ok':
        return '✓'
      case 'err':
        return '✕'
      case 'inf':
        return 'ℹ'
      case 'warn':
        return '⚠'
      default:
        return '•'
    }
  }

  return (
    <div className="toasts">
      {notifications.map((notif) => (
        <div
          key={notif.id}
          className={`toast ${notif.type}`}
          role="alert"
        >
          <span>{getIcon(notif.type)}</span>
          <span>{notif.message}</span>
        </div>
      ))}
    </div>
  )
}
