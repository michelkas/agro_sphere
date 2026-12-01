/**
 * Small fetch wrapper shared by frontend services.
 * Public VITE_* settings are compiled into the browser bundle; never put secrets here.
 */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

export async function request({ endpoint, method = 'GET', body, headers = {}, signal } = {}) {
  if (!endpoint) throw new Error('Configurez l’endpoint API avant de lancer la requête.')
  const url = /^https?:\/\//i.test(endpoint)
    ? endpoint
    : `${API_BASE_URL.replace(/\/$/, '')}/${endpoint.replace(/^\//, '')}`
  const normalizedMethod = method.toUpperCase()
  const response = await fetch(url, {
    method: normalizedMethod,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: normalizedMethod === 'GET' || normalizedMethod === 'HEAD' ? undefined : JSON.stringify(body) }),
    signal,
  })
  if (!response.ok) {
    const message = await response.text().catch(() => '')
    throw new Error(`Erreur API ${response.status}${message ? ` : ${message}` : ''}`)
  }
  if (response.status === 204) return null
  const contentType = response.headers.get('content-type') ?? ''
  return contentType.includes('application/json') ? response.json() : response.text()
}

/** Endpoint/method configuration for each backend resource. */
export const apiConfig = {
  catalog: { endpoint: '/products', method: 'GET' },
  categories: { endpoint: '/categories', method: 'GET' },
  weather: { endpoint: '/weather/station', method: 'GET' },
}

/** Example: const products = await api.catalog({ page: 1 }); */
export const api = {
  catalog: (body, options = {}) => request({ ...apiConfig.catalog, ...(body === undefined ? {} : { body }), ...options }),
  categories: (body, options = {}) => request({ ...apiConfig.categories, ...(body === undefined ? {} : { body }), ...options }),
  weather: (body, options = {}) => request({ ...apiConfig.weather, ...(body === undefined ? {} : { body }), ...options }),
}
