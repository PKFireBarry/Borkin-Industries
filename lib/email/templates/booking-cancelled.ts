import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { PlatformService } from '@/types/service'
import { buildEmail, firstName, type Email } from '../layout'
import { BUSINESS } from '../layout'
import { REASON, paths, serviceNames, shortDates, sitterPrice, visitBlock } from '../utils'

/** To the pet owner: the sitter cancelled a booking they had accepted. */
export function createContractorCancelledClientEmail(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[]): Email {
  const sitter = firstName(contractor.name)
  return buildEmail({
    subject: `${contractor.name} had to cancel your ${shortDates(booking)} booking`,
    preview: "Your card wasn't charged. We can help you rebook.",
    tone: 'pink',
    icon: 'cancelled',
    heading: `${sitter} had to cancel`,
    greeting: `Hi ${firstName(client.name)},`,
    intro: [`We're sorry, ${contractor.name} had to cancel your booking. Your card wasn't charged.`],
    card: [
      visitBlock(booking),
      { kind: 'rows', rows: [{ label: 'With', value: contractor.name }, { label: 'For', value: serviceNames(booking, services) }] },
    ],
    action: { label: 'Find another sitter', path: paths.sitters },
    after: [
      {
        kind: 'steps',
        title: 'We can rebook it with you',
        items: [
          `Call ${BUSINESS.phone} and mention this cancellation.`,
          `We'll help you find a new time with ${sitter} if possible, or a similar sitter who is free.`,
          'Tell us about any special requirements and we\'ll plan around them.',
        ],
      },
    ],
    reason: REASON.owner,
  })
}

/** To the sitter: the pet owner cancelled a gig the sitter had accepted. */
export function createGigCancelledContractorEmail(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[]): Email {
  return buildEmail({
    subject: `Cancelled: ${client.name} on ${shortDates(booking)}`,
    preview: "You don't need to go. Your rating isn't affected.",
    tone: 'pink',
    icon: 'cancelled',
    heading: 'This gig was cancelled',
    greeting: `Hi ${firstName(contractor.name)},`,
    intro: [
      `${client.name} cancelled this booking, so you don't need to go.`,
      "Your rating isn't affected, and the time is free on your calendar again.",
    ],
    card: [visitBlock(booking), { kind: 'rows', rows: [{ label: 'For', value: client.name }] }, sitterPrice(booking, services, 'Would have earned')],
    action: { label: 'See my gigs', path: paths.gigs },
    link: { label: 'Update my availability', path: paths.availability },
    reason: REASON.sitter,
  })
}
