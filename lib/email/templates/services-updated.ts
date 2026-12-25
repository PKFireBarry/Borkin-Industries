import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { PlatformService } from '@/types/service'
import { buildEmail, firstName, type Email } from '../layout'
import type { Block } from '../layout'
import { REASON, contactRows, ownerPrice, paths, serviceName, shortDates, sitterPrice, stayExtras, visitBlock, visitLines } from '../utils'

type BookedServices = NonNullable<Booking['services']>
type PreviousDates = { startDate: string; endDate: string; endTime?: string }

/** What the owner changed it from. The new dates and services are on the card already. */
function changedFrom(booking: Booking, services: PlatformService[], previousServices?: BookedServices, previousDates?: PreviousDates) {
  const dates = previousDates && visitLines({ ...previousDates, time: { startTime: booking.time?.startTime, endTime: previousDates.endTime } })
  const names = (list?: BookedServices) => (list || []).map((s) => serviceName(s, services))
  const block = (lines: string[]): Block[] => [{ kind: 'before', lines }]
  return {
    dates: dates && dates.join() !== visitLines(booking).join() ? block(dates) : [],
    services: previousServices && names(previousServices).join() !== names(booking.services).join() ? block(names(previousServices)) : [],
  }
}

/** To the sitter: the owner changed the booking, so it needs a yes, or a new one. */
export function createServicesUpdatedContractorEmail(
  booking: Booking,
  client: Client,
  contractor: Contractor,
  services: PlatformService[],
  previousServices?: BookedServices,
  previousDates?: PreviousDates,
  statusReverted?: boolean
): Email {
  const owner = firstName(client.name)
  const was = changedFrom(booking, services, previousServices, previousDates)
  return buildEmail({
    subject: `${statusReverted ? 'Re-Approval Required' : 'Booking Updated'} - ${client.name} (${shortDates(booking)})`,
    preview: 'Please accept or decline the new details.',
    tone: 'butter',
    icon: 'update',
    heading: `${owner} changed their booking`,
    greeting: `Hi ${firstName(contractor.name)},`,
    intro: [
      statusReverted
        ? `${client.name} changed a booking you had accepted, so it's waiting for your answer again. Please accept or decline the new details.`
        : `${client.name} changed a request you haven't answered yet. Please accept or decline the new details.`,
    ],
    card: [
      visitBlock(booking),
      ...was.dates,
      { kind: 'rows', rows: [{ label: 'For', value: client.name }, ...contactRows(client, true)] },
      ...was.services,
      sitterPrice(booking, services),
    ],
    action: { label: 'Accept or decline', path: paths.gig(booking.id) },
    link: { label: `Message ${owner}`, path: paths.chat(booking.id) },
    after: stayExtras(booking, services),
    reason: REASON.sitter,
  })
}

/** To the pet owner: their change was saved. */
export function createServicesUpdatedClientEmail(
  booking: Booking,
  client: Client,
  contractor: Contractor,
  services: PlatformService[],
  previousServices?: BookedServices,
  previousDates?: PreviousDates,
  statusReverted?: boolean
): Email {
  const sitter = firstName(contractor.name)
  const was = changedFrom(booking, services, previousServices, previousDates)
  return buildEmail({
    subject: statusReverted
      ? `Booking Update Submitted - Re-Approval Pending from ${contractor.name}`
      : `Booking Updated Successfully - ${contractor.name}`,
    preview: `Your booking is waiting for ${sitter} to accept.`,
    tone: 'butter',
    icon: 'update',
    heading: 'Your changes are saved',
    greeting: `Hi ${firstName(client.name)},`,
    intro: [
      statusReverted
        ? `Because the dates changed, your booking is no longer confirmed. ${contractor.name} needs to accept the new details, and we'll email you either way.`
        : `Your request is updated and still waiting for ${contractor.name} to accept. We'll email you either way.`,
    ],
    card: [
      visitBlock(booking),
      ...was.dates,
      { kind: 'rows', rows: [{ label: 'With', value: contractor.name }] },
      ...was.services,
      ownerPrice(booking, services, 'Total'),
    ],
    action: { label: 'See my booking', path: paths.booking(booking.id) },
    reason: REASON.owner,
  })
}
