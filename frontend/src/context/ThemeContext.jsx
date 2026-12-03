import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext(null)
const THEME_STORAGE_KEY = 'nexacare-theme'
const THEME_MODES = ['system', 'light', 'dark']

function readStoredThemeMode() {
  if (typeof window === 'undefined') return 'system'
  try {
    const storedMode = window.localStorage.getItem(THEME_STORAGE_KEY)
    return THEME_MODES.includes(storedMode) ? storedMode : 'system'
  } catch (error) {
    console.warn('Unable to read the saved theme preference', error)
    return 'system'
  }
}

function readSystemTheme() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(mode, systemTheme) {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = mode === 'system' ? systemTheme : mode
}

const initialThemeMode = readStoredThemeMode()
const initialSystemTheme = readSystemTheme()
applyTheme(initialThemeMode, initialSystemTheme)

export function ThemeProvider({ children }) {
  const [themeMode, setThemeModeState] = useState(initialThemeMode)
  const [systemTheme, setSystemTheme] = useState(initialSystemTheme)
  const resolvedTheme = themeMode === 'system' ? systemTheme : themeMode

  useEffect(() => {
    applyTheme(themeMode, systemTheme)
  }, [themeMode, systemTheme])

  useEffect(() => {
    if (themeMode !== 'system' || typeof window.matchMedia !== 'function') return undefined

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const currentSystemTheme = mediaQuery.matches ? 'dark' : 'light'
    setSystemTheme(currentSystemTheme)
    applyTheme('system', currentSystemTheme)
    const handleChange = (event) => {
      const nextSystemTheme = event.matches ? 'dark' : 'light'
      setSystemTheme(nextSystemTheme)
      applyTheme('system', nextSystemTheme)
    }

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange)
      return () => mediaQuery.removeEventListener('change', handleChange)
    }

    mediaQuery.addListener(handleChange)
    return () => mediaQuery.removeListener(handleChange)
  }, [themeMode])

  const setThemeMode = useCallback((mode) => {
    if (!THEME_MODES.includes(mode)) {
      throw new Error(`Unsupported theme mode: ${mode}`)
    }

    setThemeModeState(mode)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode)
    } catch (error) {
      console.warn('Unable to save the theme preference', error)
    }
  }, [])

  return (
    <ThemeContext.Provider value={{ themeMode, resolvedTheme, setThemeMode }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within ThemeProvider')
  return context
}
