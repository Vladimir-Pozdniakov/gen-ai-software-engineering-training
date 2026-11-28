// Client-side validation mirroring the backend ticket rules.
export const CATEGORIES = ['account_access', 'technical_issue', 'billing_question', 'feature_request', 'bug_report', 'other']
export const PRIORITIES = ['urgent', 'high', 'medium', 'low']
export const STATUSES = ['new', 'in_progress', 'waiting_customer', 'resolved', 'closed']
export const SOURCES = ['web_form', 'email', 'api', 'chat', 'phone']
export const DEVICES = ['desktop', 'mobile', 'tablet']

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateTicket(t) {
  const errors = {}
  if (!t.customer_id?.trim()) errors.customer_id = 'Customer ID is required'
  if (!t.customer_name?.trim()) errors.customer_name = 'Customer name is required'
  if (!t.customer_email?.trim()) errors.customer_email = 'Email is required'
  else if (!EMAIL_RE.test(t.customer_email.trim())) errors.customer_email = 'Enter a valid email address'
  const subject = t.subject?.trim() ?? ''
  if (!subject) errors.subject = 'Subject is required'
  else if (subject.length > 200) errors.subject = 'Subject must be at most 200 characters'
  const desc = t.description ?? ''
  if (desc.trim().length < 10) errors.description = 'Description must be at least 10 characters'
  else if (desc.length > 2000) errors.description = 'Description must be at most 2000 characters'
  return errors
}

export const label = (v) => (v ? v.replace(/_/g, ' ') : '—')
