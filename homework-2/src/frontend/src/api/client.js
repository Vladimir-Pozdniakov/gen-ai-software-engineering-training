// Thin fetch wrapper around the FastAPI backend.
const BASE = import.meta.env.VITE_API_BASE ?? (import.meta.env.DEV ? '/api' : '')

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

// FastAPI returns {detail: string} or {detail: [{loc, msg}]} (422).
export function formatDetail(detail) {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((d) => `${(d.loc || []).filter((p) => p !== 'body').join('.')}: ${d.msg}`)
      .join('; ')
  }
  return 'Unexpected error'
}

async function request(path, options = {}) {
  let res
  try {
    res = await fetch(BASE + path, options)
  } catch {
    throw new ApiError('Cannot reach the API. Is the backend running?', 0)
  }
  if (res.status === 204) return null
  let body = null
  try {
    body = await res.json()
  } catch {
    /* non-JSON body */
  }
  if (!res.ok) throw new ApiError(formatDetail(body?.detail) || res.statusText, res.status, body)
  return body
}

const json = (method, data) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
})

export const api = {
  list(filters = {}) {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v))
    const qs = params.toString()
    return request('/tickets' + (qs ? `?${qs}` : ''))
  },
  get: (id) => request(`/tickets/${id}`),
  create: (data, autoClassify = false) =>
    request(`/tickets${autoClassify ? '?auto_classify=true' : ''}`, json('POST', data)),
  update: (id, data) => request(`/tickets/${id}`, json('PUT', data)),
  remove: (id) => request(`/tickets/${id}`, { method: 'DELETE' }),
  classify: (id) => request(`/tickets/${id}/auto-classify`, { method: 'POST' }),
  importFile(file, autoClassify = false) {
    const form = new FormData()
    form.append('file', file)
    return request(`/tickets/import${autoClassify ? '?auto_classify=true' : ''}`, {
      method: 'POST',
      body: form,
    })
  },
}
