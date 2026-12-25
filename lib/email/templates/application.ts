import { BUSINESS, buildEmail, firstName, type Email } from '../layout'

export interface Applicant {
  name: string
  email: string
  phone?: string
  city?: string
  state?: string
}

const REASON = 'You got this because you applied to be a sitter with Borkin Industries.'

/** To the applicant: we have it. */
export function createApplicationReceivedEmail(applicant: Applicant): Email {
  return buildEmail({
    subject: `Application Received - Thank you for applying to ${BUSINESS.name}`,
    preview: 'Our team will look at it and email you either way.',
    tone: 'sky',
    icon: 'heart',
    heading: 'We got your application',
    greeting: `Hi ${firstName(applicant.name)},`,
    intro: [
      `Thank you for applying to be a sitter with ${BUSINESS.name}. Our team is looking at your application, and we'll email you once there's a decision.`,
      'You don\'t need to do anything until then.',
    ],
    card: [],
    reason: REASON,
  })
}

/** To the team: someone new to look at. */
export function createNewApplicationTeamEmail(applicant: Applicant): Email {
  const place = [applicant.city, applicant.state].filter(Boolean).join(', ')
  return buildEmail({
    subject: `New Application - ${applicant.name} wants to be a sitter`,
    preview: 'It is waiting for you in the admin portal.',
    tone: 'butter',
    icon: 'paw',
    heading: 'A new sitter applied',
    intro: [`${applicant.name} sent in an application, and it's waiting for your answer.`],
    card: [
      {
        kind: 'rows',
        rows: [
          { label: 'Name', value: applicant.name },
          { label: 'Email', value: applicant.email, href: `mailto:${applicant.email}` },
          ...(applicant.phone ? [{ label: 'Phone', value: applicant.phone, href: `tel:${applicant.phone.replace(/[^\d+]/g, '')}` }] : []),
          ...(place ? [{ label: 'Lives in', value: place }] : []),
        ],
      },
    ],
    action: { label: 'Look at the application', path: '/admin/applications' },
    reason: 'You got this because you run the admin portal.',
    internal: true,
  })
}

/** To the applicant: they're in, and what to set up. */
export function createApplicationApprovedEmail(applicant: Applicant): Email {
  return buildEmail({
    subject: `Application Approved - Welcome to ${BUSINESS.name}!`,
    preview: 'Three things to set up before your first gig.',
    tone: 'mint',
    icon: 'confirmed',
    heading: 'Welcome to the team!',
    greeting: `Hi ${firstName(applicant.name)},`,
    intro: ['Good news: your application was approved. Pet owners can book you once the first two steps below are done.'],
    card: [
      {
        kind: 'steps',
        title: 'Before your first gig',
        items: [
          'Add the services you offer and your prices on your profile.',
          'Connect your bank on the Payments page, so you can be paid.',
          'Block any days you can\'t work on the Availability page.',
        ],
      },
    ],
    action: { label: 'Set up my account', path: '/dashboard/contractor' },
    reason: REASON,
  })
}

/** To the applicant: not this time. */
export function createApplicationDeclinedEmail(applicant: Applicant): Email {
  return buildEmail({
    subject: `Application Update - Your application to ${BUSINESS.name}`,
    preview: 'Thank you for applying.',
    tone: 'lilac',
    icon: 'mail',
    heading: 'About your application',
    greeting: `Hi ${firstName(applicant.name)},`,
    intro: [
      `Thank you for applying to ${BUSINESS.name} and for the time you put into it. We've looked at your application, and we're not able to offer you a place as a sitter right now.`,
      'If you have a question about it, just reply to this email.',
    ],
    card: [],
    reason: REASON,
  })
}
