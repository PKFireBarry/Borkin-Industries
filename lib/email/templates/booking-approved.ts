import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { PlatformService } from '@/types/service'
import { buildEmail, firstName, type Email } from '../layout'
import { REASON, contactRows, ownerPrice, paths, shortDates, visitBlock } from '../utils'

/** To the pet owner: the sitter accepted. */
export function createBookingApprovedClientEmail(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[]): Email {
  const sitter = firstName(contractor.name)
  return buildEmail({
    subject: `Confirmed: ${contractor.name} on ${shortDates(booking)}`,
    preview: `${sitter} accepted your booking. You pay after the visit.`,
    tone: 'mint',
    icon: 'confirmed',
    heading: "You're booked!",
    greeting: `Hi ${firstName(client.name)},`,
    intro: [`${contractor.name} accepted your request, so your booking is confirmed.`],
    card: [
      visitBlock(booking),
      { kind: 'rows', rows: [{ label: 'With', value: contractor.name }, ...contactRows(contractor)] },
      ownerPrice(booking, services, 'Due after the visit'),
    ],
    action: { label: 'See my booking', path: paths.booking(booking.id) },
    link: { label: `Message ${sitter}`, path: paths.chat(booking.id) },
    after: [
      {
        kind: 'steps',
        title: 'How payment works',
        items: [
          `After the visit, ${sitter} marks it complete.`,
          'We email you to confirm that everything was done.',
          `Your card is charged when you confirm, and ${sitter} gets paid.`,
        ],
      },
    ],
    reason: REASON.owner,
  })
}
