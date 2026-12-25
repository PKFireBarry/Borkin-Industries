import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { PlatformService } from '@/types/service'
import { buildEmail, firstName, type Email } from '../layout'
import { REASON, paths, serviceNames, shortDates, visitBlock } from '../utils'

/** To the pet owner: the sitter turned the request down. */
export function createBookingDeclinedClientEmail(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[]): Email {
  const sitter = firstName(contractor.name)
  return buildEmail({
    subject: `${contractor.name} can't take your ${shortDates(booking)} booking`,
    preview: "Your card wasn't charged. Other sitters may be free.",
    tone: 'pink',
    icon: 'cancelled',
    heading: `${sitter} can't make it this time`,
    greeting: `Hi ${firstName(client.name)},`,
    intro: [`We're sorry, ${contractor.name} can't take your booking request. Your card wasn't charged.`],
    card: [
      visitBlock(booking),
      { kind: 'rows', rows: [{ label: 'With', value: contractor.name }, { label: 'For', value: serviceNames(booking, services) }] },
    ],
    action: { label: 'Find another sitter', path: paths.sitters },
    after: [
      {
        kind: 'note',
        title: 'Want a hand?',
        text: 'Call or email us and we can help match you with someone who is free. Moving your dates a little can also open up more choices.',
      },
    ],
    reason: REASON.owner,
  })
}
