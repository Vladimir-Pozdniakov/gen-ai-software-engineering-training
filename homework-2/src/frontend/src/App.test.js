// @vitest-environment jsdom
import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import App from './App.vue'
import { api } from './api/client'
import router from './router'

const ticket = (id, subject) => ({
  id, subject, customer_id: 'C1', customer_name: 'A', customer_email: 'a@b.com',
  description: 'This is a valid description', category: 'other', priority: 'medium',
  status: 'new', assigned_to: null, tags: [], metadata: {},
})

const flush = async () => {
  await new Promise((resolve) => setTimeout(resolve))
  await nextTick()
}

let app, root

async function openAt(path) {
  router.push(path)
  await router.isReady()
  root = document.createElement('div')
  app = createApp(App).use(router).use(createPinia())
  app.mount(root)
  await flush()
}

const heading = () => root.querySelector('h1').textContent
const subjectInput = () =>
  [...root.querySelectorAll('label')].find((l) => l.textContent.startsWith('Subject')).querySelector('input')

describe('navigating between routes that share a view', () => {
  afterEach(() => {
    app.unmount()
    vi.restoreAllMocks()
  })

  // Regression: the edit form was reused for /new, so Save created a duplicate.
  it('gives an empty form for a new ticket after editing one', async () => {
    vi.spyOn(api, 'get').mockResolvedValue(ticket('a', 'Ticket A'))
    await openAt('/tickets/a/edit')
    expect(subjectInput().value).toBe('Ticket A')

    await router.push('/new')
    await flush()
    expect(heading()).toBe('New ticket')
    expect(subjectInput().value).toBe('')
  })

  it('loads the other ticket when only the id changes', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (id) => ticket(id, `Ticket ${id}`))
    await openAt('/tickets/a')
    await router.push('/tickets/b')
    await flush()
    expect(heading()).toBe('Ticket b')
  })
})
