import { createApiClient } from './api'
import apiAuth from './apiAuth.jsx'

const api = createApiClient()

function publishAuthChange(user) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('agro-auth-change', { detail: user }))
  }
}

export async function getCurrentUser() {
  const { data } = await apiAuth.get('/accounts/me/')
  return data
}

export function getApiErrorMessage(error) {
  const data = error?.response?.data
  if (!data) return 'Une erreur est survenue. Vérifiez votre connexion puis réessayez.'

  const detail = data.detail ?? data.non_field_errors?.[0]
  if (detail) {
    if (String(detail).toLowerCase().includes('no active account')) {
      return 'Adresse e-mail ou mot de passe incorrect.'
    }
    return detail
  }

  const firstFieldError = Object.values(data).flat(Infinity).find((value) => typeof value === 'string')
  return firstFieldError ?? 'Les informations saisies ne sont pas valides.'
}

export async function signIn(email, password) {
  const normalizedEmail = email.trim().toLowerCase()
  const { data } = await api.post('/accounts/token/', { username: normalizedEmail, password })
  try {
    globalThis.localStorage?.setItem('access', data.access)
    if (data.refresh) globalThis.localStorage?.setItem('refresh', data.refresh)
  } catch {
    // L'authentification reste valide pour cette session même si le stockage est bloqué.
  }
  let user
  try {
    user = await getCurrentUser()
  } catch (error) {
    try {
      globalThis.localStorage?.removeItem('access')
      globalThis.localStorage?.removeItem('refresh')
    } catch {
      // Keep the API error for the form while failing closed.
    }
    throw error
  }
  publishAuthChange(user)
  return user
}

export async function signUp({ fullName, email, password }) {
  const nameParts = fullName.trim().split(/\s+/)
  const firstName = nameParts.shift() ?? ''
  const lastName = nameParts.join(' ')
  const normalizedEmail = email.trim().toLowerCase()

  await api.post('/accounts/register/', {
    username: normalizedEmail,
    email: normalizedEmail,
    first_name: firstName,
    last_name: lastName,
    password,
  })

  return signIn(normalizedEmail, password)
}

export function signOut() {
  try {
    globalThis.localStorage?.removeItem('access')
    globalThis.localStorage?.removeItem('refresh')
  } catch {
    // L'état en mémoire est quand même effacé.
  }
  publishAuthChange(null)
}

export async function switchActiveRole(roleId) {
  const { data } = await apiAuth.post('/accounts/switch-role/', { role_id: roleId })
  publishAuthChange(data)
  return data
}

