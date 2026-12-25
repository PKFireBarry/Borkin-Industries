import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { PlatformService } from '@/types/service'
import { buildEmail, firstName, type Email } from '../layout'
import { REASON, ownerPrice, paths, shortDates, visitBlock } from '../utils'

/** To the pet owner: the visit is confirmed and their card was charged. */
export function createBookingCompletedClientEmail(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[]): Email {
  const sitter = firstName(contractor.name)
  return buildEmail({
    subject: `Your receipt for ${contractor.name}, ${shortDates(booking)}`,
    preview: 'Thank you for choosing Borkin Industries. Here is your receipt.',
    tone: 'mint',
    icon: 'receipt',
    heading: 'All done, thank you!',
    greeting: `Hi ${firstName(client.name)},`,
    intro: [`Your visit with ${contractor.name} is complete and your payment went through. This is your receipt.`],
    card: [visitBlock(booking), { kind: 'rows', rows: [{ label: 'With', value: contractor.name }] }, ownerPrice(booking, services, 'Charged to your card', 'Receipt')],
    action: { label: 'Leave a review', path: paths.booking(booking.id), note: `It helps ${sitter} and other pet parents.` },
    link: { label: `Book ${sitter} again`, path: paths.sitter(contractor.id) },
    reason: REASON.owner,
  })
}
