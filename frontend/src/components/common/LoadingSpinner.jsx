import React from 'react'

export default function LoadingSpinner({ label = 'Loading…' }) {
  return (
    <div style={{ padding: '24px', textAlign: 'center' }}>
      <div className="spinner" style={{ margin: '0 auto 10px', width: '24px', height: '24px', border: '4px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      <div style={{ fontSize: '0.95rem', color: 'var(--text-muted)' }}>{label}</div>
    </div>
  )
}
