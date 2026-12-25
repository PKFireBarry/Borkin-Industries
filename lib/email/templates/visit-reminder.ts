import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { PlatformService } from '@/types/service'
import { buildEmail, firstName, type Email } from '../layout'
import { REASON, contactRows, ownerPrice, paths, serviceNames, shortDates, sitterPrice, stayExtras, visitBlock } from '../utils'

const headline = (daysAway: number, what: string) =>
  daysAway <= 1 ? `Your ${what} is tomorrow` : daysAway === 7 ? `Your ${what} is a week away` : `Your ${what} is in ${daysAway} days`

/** To the pet owner, about a week before and the day before. */
export function createVisitReminderClientEmail(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[], daysAway: number): Email {
  const sitter = firstName(contractor.name)
  const heading = headline(daysAway, 'visit')
  return buildEmail({
    subject: `Visit Reminder - ${contractor.name} (${shortDates(booking)})`,
    preview: `${heading}. Here's what to have ready.`,
    tone: 'sky',
    icon: 'bell',
    heading,
    greeting: `Hi ${firstName(client.name)},`,
    intro: [`${contractor.name} is booked to look after your pets. Here are the details.`],
    card: [
      visitBlock(booking),
      { kind: 'rows', rows: [{ label: 'With', value: contractor.name }, { label: 'For', value: serviceNames(booking, services) }, ...contactRows(contractor)] },
      ownerPrice(booking, services, 'Due after the visit'),
    ],
    action: { label: 'See my booking', path: paths.booking(booking.id) },
    link: { label: `Message ${sitter}`, path: paths.chat(booking.id) },
    after: [
      {
        kind: 'steps',
        title: 'Before the visit',
        items: [
          'Have food, medicine, leashes and litter ready, enough for the whole visit.',
          `Tell ${sitter} how to get in, or where to meet.`,
          "Check that your pets' details and your emergency contact are up to date in the app.",
        ],
      },
      {
        kind: 'note',
        title: 'Plans changed?',
        text: daysAway > 2 ? 'You can change your booking in the app until 48 hours before it starts.' : `Message ${sitter} or call us as soon as you can.`,
      },
    ],
    reason: REASON.owner,
  })
}

/** To the sitter, on the same days. */
export function createVisitReminderContractorEmail(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[], daysAway: number): Email {
  const owner = firstName(client.name)
  const heading = headline(daysAway, 'gig')
  return buildEmail({
    subject: `Gig Reminder - ${client.name} (${shortDates(booking)})`,
    preview: `${heading}.`,
    tone: 'sky',
    icon: 'bell',
    heading,
    greeting: `Hi ${firstName(contractor.name)},`,
    intro: [`You're booked with ${client.name}. Their pets' details are on the gig in the app.`],
    card: [
      visitBlock(booking),
      { kind: 'rows', rows: [{ label: 'For', value: client.name }, ...contactRows(client, true)] },
      sitterPrice(booking, services),
    ],
    action: { label: 'See my gig', path: paths.gig(booking.id) },
    link: { label: `Message ${owner}`, path: paths.chat(booking.id) },
    after: [...stayExtras(booking, services), { kind: 'note', title: 'After the visit', text: `Mark it complete in the app. ${owner} then confirms it and you get paid.` }],
    reason: REASON.sitter,
  })
}
