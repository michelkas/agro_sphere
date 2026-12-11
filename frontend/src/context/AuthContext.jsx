import { useCallback, useEffect, useMemo, useState } from 'react'
import apiAuth from '../services/apiAuth.jsx'
import { getCurrentUser } from '../services/auth.js'
import AuthContext from './authContext.js'

function readAccessToken() {
  try {
    return globalThis.localStorage?.getItem('access') ?? null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    const currentUser = await getCurrentUser()
    setUser(currentUser)
    return currentUser
  }, [])

  useEffect(() => {
    let mounted = true
    const handleAuthChange = (event) => setUser(event.detail ?? null)
    const refreshSessionOnFocus = () => {
      if (readAccessToken()) refreshUser().catch(() => {})
    }
    window.addEventListener('agro-auth-change', handleAuthChange)
    window.addEventListener('focus', refreshSessionOnFocus)

    async function restoreSession() {
      if (!readAccessToken()) {
        if (mounted) setLoading(false)
        return
      }
      try {
        const { data } = await apiAuth.get('/accounts/me/')
        if (mounted) setUser(data)
      } catch {
        try {
          globalThis.localStorage?.removeItem('access')
          globalThis.localStorage?.removeItem('refresh')
        } catch {
          // Keep the page usable when browser storage is disabled.
        }
        if (mounted) setUser(null)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    restoreSession()
    return () => {
      mounted = false
      window.removeEventListener('agro-auth-change', handleAuthChange)
      window.removeEventListener('focus', refreshSessionOnFocus)
    }
  }, [refreshUser])

  const value = useMemo(() => ({ user, loading, refreshUser }), [user, loading, refreshUser])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

