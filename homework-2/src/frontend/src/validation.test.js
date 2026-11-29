import { describe, it, expect } from 'vitest'
import { validateTicket, label, } from './validation'
import { formatDetail } from './api/client'

const ok = {
  customer_id: 'C1', customer_name: 'A', customer_email: 'a@b.com',
  subject: 'Hello', description: 'Long enough description',
}

describe('validateTicket', () => {
  it('accepts a valid ticket', () => expect(validateTicket(ok)).toEqual({}))
  it('flags bad email', () => expect(validateTicket({ ...ok, customer_email: 'x' }).customer_email).toBeTruthy())
  it('flags short description', () => expect(validateTicket({ ...ok, description: 'short' }).description).toBeTruthy())
  // Same cases as the backend's test_ticket_model.py: keep the two rules in step.
  it('counts description length without surrounding whitespace', () => {
    for (const description of [' '.repeat(10), '\n\t '.repeat(5), 'help      ', '   too short   ']) {
      expect(validateTicket({ ...ok, description }).description).toBeTruthy()
    }
    expect(validateTicket({ ...ok, description: '  0123456789  ' })).toEqual({})
  })
  it('flags long subject', () => expect(validateTicket({ ...ok, subject: 'x'.repeat(201) }).subject).toBeTruthy())
  it('flags missing required fields', () => {
    const e = validateTicket({})
    expect(Object.keys(e)).toEqual(expect.arrayContaining(['customer_id', 'customer_name', 'customer_email', 'subject', 'description']))
  })
})

describe('helpers', () => {
  it('label humanizes enums', () => expect(label('technical_issue')).toBe('technical issue'))
  it('formatDetail handles strings and FastAPI error lists', () => {
    expect(formatDetail('boom')).toBe('boom')
    expect(formatDetail([{ loc: ['body', 'subject'], msg: 'too long' }])).toBe('subject: too long')
  })
})
