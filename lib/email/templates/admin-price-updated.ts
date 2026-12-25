import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { PlatformService } from '@/types/service'
import { buildEmail, firstName, type Email } from '../layout'
import { REASON, ownerPrice, paths, serviceLines, shortDates, sitterPrice, visitBlock } from '../utils'

type BookedServices = NonNullable<Booking['services']>

const before = (previous: BookedServices, booking: Booking, services: PlatformService[]) =>
  serviceLines(previous, booking, services).map((l) => `${l.name}${l.detail ? `, ${l.detail}` : ''}: ${l.amount}`)

/** To the pet owner: the team changed what their booking costs. */
export function createAdminPriceUpdatedClientEmail(
  booking: Booking,
  client: Client,
  contractor: Contractor,
  services: PlatformService[],
  previousServices: BookedServices
): Email {
  return buildEmail({
    subject: `New price for your ${shortDates(booking)} booking with ${contractor.name}`,
    preview: 'Our team updated the price of your booking.',
    tone: 'lilac',
    icon: 'price',
    heading: 'Your price has changed',
    greeting: `Hi ${firstName(client.name)},`,
    intro: [`Our team updated the price of your booking with ${contractor.name}. The new total is what your card is charged after the visit. If it isn't what you expected, please get in touch before then.`],
    card: [
      visitBlock(booking),
      { kind: 'before', lines: before(previousServices, booking, services) },
      ownerPrice(booking, services, 'New total', 'New price'),
    ],
    action: { label: 'See my booking', path: paths.booking(booking.id) },
    reason: REASON.owner,
  })
}

/** To the sitter: the team changed what a gig pays. */
export function createAdminPriceUpdatedContractorEmail(
  booking: Booking,
  client: Client,
  contractor: Contractor,
  services: PlatformService[],
  previousServices: BookedServices
): Email {
  return buildEmail({
    subject: `New price for your ${shortDates(booking)} gig with ${client.name}`,
    preview: 'Our team updated what this gig pays.',
    tone: 'lilac',
    icon: 'price',
    heading: 'Your gig has a new price',
    greeting: `Hi ${firstName(contractor.name)},`,
    intro: [`Our team updated the price of your gig with ${client.name}. We've emailed them too.`],
    card: [
      visitBlock(booking),
      { kind: 'before', lines: before(previousServices, booking, services) },
      sitterPrice(booking, services, 'You now earn'),
    ],
    action: { label: 'See my gig', path: paths.gig(booking.id) },
    reason: REASON.sitter,
  })
}
