import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './client'

const UNREACHABLE = 'Cannot reach the API. Is the backend running?'

const respond = (status, body = '', statusText = '') =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(body, { status, statusText })))

describe('request errors', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('reports an unreachable API when fetch itself fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('fetch failed') }))
    await expect(api.list()).rejects.toMatchObject({ message: UNREACHABLE, status: 0 })
  })

  // Regression: the Vite dev proxy answers 502 when the backend is down, which showed "Unexpected error".
  it.each([502, 503, 504])('reports an unreachable API for a %i gateway response', async (status) => {
    respond(status)
    await expect(api.list()).rejects.toMatchObject({ message: UNREACHABLE, status })
  })

  // A crash in a running backend must not be reported as "unreachable".
  it('names the status of an error that has no JSON body', async () => {
    respond(500, 'Internal Server Error', 'Internal Server Error')
    await expect(api.list()).rejects.toMatchObject({ message: 'Internal Server Error', status: 500 })
    respond(500)
    await expect(api.list()).rejects.toMatchObject({ message: 'Request failed (HTTP 500)' })
  })

  it('keeps the detail sent by the API', async () => {
    respond(404, JSON.stringify({ detail: 'Ticket x not found' }))
    await expect(api.get('x')).rejects.toMatchObject({ message: 'Ticket x not found', status: 404 })
  })
})
