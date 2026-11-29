// @vitest-environment jsdom
// Regression: a slower, older request used to overwrite the results for the current filters.
import { createPinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import App from '../App.vue'
import { api } from '../api/client'
import router from '../router'

const ticket = (subject) => ({
  id: subject, subject, customer_name: 'A', category: 'other', priority: 'medium',
  status: 'new', created_at: '2026-01-01T00:00:00Z',
})

let app, root, requests

const flush = async () => {
  await vi.advanceTimersByTimeAsync(0)
  await nextTick()
}

async function search(text) {
  const input = root.querySelector('input[type="search"]')
  input.value = text
  input.dispatchEvent(new Event('input'))
  await nextTick()
  await vi.advanceTimersByTimeAsync(200) // the debounce
}

describe('TicketList with overlapping requests', () => {
  beforeEach(async () => {
    vi.useFakeTimers()
    requests = []
    vi.spyOn(api, 'list').mockImplementation(
      () => new Promise((resolve, reject) => requests.push({ resolve, reject })),
    )
    router.push('/')
    await router.isReady()
    root = document.createElement('div')
    app = createApp(App).use(router).use(createPinia())
    app.mount(root)
    requests[0].resolve([])
    await flush()
    await search('first')
    await search('second')
  })

  afterEach(() => {
    app.unmount()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('ignores an older response that arrives last', async () => {
    requests[2].resolve([ticket('second result')])
    await flush()
    requests[1].resolve([ticket('first result')])
    await flush()
    expect(root.textContent).toContain('second result')
    expect(root.textContent).not.toContain('first result')
  })

  it('keeps loading until the latest response arrives', async () => {
    requests[1].resolve([ticket('first result')])
    await flush()
    expect(root.textContent).toContain('Loading…')
    expect(root.textContent).not.toContain('first result')
    requests[2].resolve([ticket('second result')])
    await flush()
    expect(root.textContent).toContain('second result')
    expect(root.textContent).not.toContain('Loading…')
  })

  it('does not report the failure of an older request', async () => {
    requests[2].resolve([ticket('second result')])
    await flush()
    requests[1].reject(new Error('boom'))
    await flush()
    expect(root.textContent).not.toContain('Could not load tickets')
  })
})
