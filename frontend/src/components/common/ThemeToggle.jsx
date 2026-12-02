import React, { useEffect, useRef, useState } from 'react'
import { useTheme } from '../../context/ThemeContext'

const modes = [
  { value: 'system', label: 'Auto' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

function ThemeIcon({ mode }) {
  if (mode === 'light') {
    return <><circle cx="12" cy="12" r="3.5" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>
  }
  if (mode === 'dark') {
    return <path d="M20.2 15.1A8.3 8.3 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" />
  }
  return <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8m-4-4v4" /></>
}

function ThemeGlyph({ mode }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <ThemeIcon mode={mode} />
    </svg>
  )
}

export default function ThemeToggle() {
  const { themeMode, setThemeMode } = useTheme()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const currentLabel = modes.find((mode) => mode.value === themeMode)?.label || 'Auto'

  useEffect(() => {
    if (!open) return undefined

    const closeOnOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <div className="theme-control" ref={rootRef}>
      <button
        type="button"
        className="theme-trigger"
        aria-label={`Color theme: ${currentLabel}`}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <ThemeGlyph mode={themeMode} />
        <span>{currentLabel}</span>
        <svg className="theme-chevron" aria-hidden="true" viewBox="0 0 12 12">
          <path d="m3 4.5 3 3 3-3" />
        </svg>
      </button>
      {open && (
        <div className="theme-options" role="group" aria-label="Choose color theme">
          {modes.map((mode) => (
            <button
              type="button"
              key={mode.value}
              className={themeMode === mode.value ? 'theme-option selected' : 'theme-option'}
              aria-pressed={themeMode === mode.value}
              onClick={() => {
                setThemeMode(mode.value)
                setOpen(false)
              }}
            >
              <ThemeGlyph mode={mode.value} />
              <span>{mode.label}</span>
              {themeMode === mode.value && <span className="theme-option-check" aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
