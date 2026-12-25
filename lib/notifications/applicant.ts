import type { Applicant } from '@/lib/email/templates'

/** The few details of a saved application that its emails need. */
export const applicantFrom = (application: Record<string, any>): Applicant => ({
  name: application.name || `${application.firstName || ''} ${application.lastName || ''}`.trim() || 'New applicant',
  email: application.email || '',
  phone: application.phone,
  city: application.city,
  state: application.state,
})
