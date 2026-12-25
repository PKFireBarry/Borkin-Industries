import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { PlatformService } from '@/types/service'
import { buildEmail, firstName, type Email } from '../layout'
import { REASON, contactRows, ownerPrice, paths, sitterPrice, stayExtras, visitBlock } from '../utils'

/** To the pet owner: their request is with the sitter. */
export function createBookingRequestClientEmail(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[]): Email {
  const sitter = firstName(contractor.name)
  return buildEmail({
    subject: 'Booking Request Submitted - Pending Approval',
    preview: `${sitter} still needs to accept it. Your card hasn't been charged.`,
    tone: 'sky',
    icon: 'request',
    heading: `Your request is with ${sitter}`,
    greeting: `Hi ${firstName(client.name)},`,
    intro: [`We sent your booking request to ${contractor.name} and asked for a reply within 24 hours. It isn't confirmed until ${sitter} accepts, and we'll email you either way.`],
    card: [
      visitBlock(booking),
      { kind: 'rows', rows: [{ label: 'With', value: contractor.name }, ...contactRows(contractor)] },
      ownerPrice(booking, services, 'Total'),
    ],
    action: { label: 'See my request', path: paths.booking(booking.id) },
    after: [
      {
        kind: 'steps',
        title: 'What happens next',
        items: [
          `${sitter} accepts or declines your request.`,
          `After the visit, ${sitter} marks it complete and we email you to confirm.`,
          'Your card is charged once you confirm. Nothing is charged today.',
        ],
      },
    ],
    reason: REASON.owner,
  })
}

/** To the sitter: someone wants to book them. */
export function createNewGigRequestContractorEmail(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[]): Email {
  const owner = firstName(client.name)
  return buildEmail({
    subject: `New Gig Request - ${client.name} needs your services!`,
    preview: 'Accept or decline within 24 hours.',
    tone: 'butter',
    icon: 'paw',
    heading: `${owner} would like to book you`,
    greeting: `Hi ${firstName(contractor.name)},`,
    intro: [`You have a new gig request. Please accept or decline it within 24 hours, because ${owner} is waiting to hear.`],
    card: [
      visitBlock(booking),
      { kind: 'rows', rows: [{ label: 'For', value: client.name }, ...contactRows(client, true)] },
      sitterPrice(booking, services),
    ],
    action: { label: 'Accept or decline', path: paths.gig(booking.id) },
    link: { label: `Message ${owner}`, path: paths.chat(booking.id) },
    after: stayExtras(booking, services),
    reason: REASON.sitter,
  })
}
