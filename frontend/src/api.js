const apiBaseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '')

export function getApiBaseUrl() {
  return apiBaseUrl
}

function messageFromPayload(payload, status) {
  if (typeof payload?.detail === 'string') return payload.detail
  if (payload && typeof payload === 'object') {
    const fieldMessages = Object.entries(payload)
      .map(([field, messages]) => {
        const text = Array.isArray(messages) ? messages.join(' ') : String(messages)
        return field === 'non_field_errors' ? text : `${field}: ${text}`
      })
      .filter(Boolean)
    if (fieldMessages.length) return fieldMessages.join(' ')
  }
  return `La API respondió con un error (${status}).`
}

export async function apiRequest(path, { method = 'GET', body, token, signal } = {}) {
  if (!apiBaseUrl) {
    throw new Error('Falta configurar VITE_API_URL para conectarse con la API.')
  }

  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('No se pudo conectar con el servidor. Intenta de nuevo.')
  }

  if (response.status === 204) return null

  let payload = null
  try {
    payload = await response.json()
  } catch {
    // Algunos errores de proxy pueden devolver una respuesta sin JSON.
  }

  if (!response.ok) {
    const error = new Error(messageFromPayload(payload, response.status))
    error.status = response.status
    error.data = payload
    throw error
  }
  return payload
}

export function apiGet(path, options = {}) {
  return apiRequest(path, options)
}

