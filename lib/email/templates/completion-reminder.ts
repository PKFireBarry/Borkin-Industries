import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { PlatformService } from '@/types/service'
import { buildEmail, firstName, type Email } from '../layout'
import { REASON, money, ownerPrice, paths, shortDates, visitBlock } from '../utils'

/**
 * To the pet owner: the sitter marked the visit complete. The first goes out right
 * then. The second is only sent by the daily job once automatic release is on.
 */
export function createCompletionReminderEmail(
  booking: Booking,
  client: Client,
  contractor: Contractor,
  services: PlatformService[],
  completionUrl: string,
  reminderNumber: number
): Email {
  const sitter = firstName(contractor.name)
  const last = reminderNumber >= 2
  const total = money(booking.paymentAmount || 0)
  return buildEmail({
    subject: last
      ? `Last reminder: please confirm your ${shortDates(booking)} visit`
      : `${contractor.name} finished your visit. Please confirm it`,
    preview: `Confirming charges your card ${total} and pays ${sitter}.`,
    tone: 'butter',
    icon: 'bell',
    heading: last ? 'Last reminder to confirm' : 'How did the visit go?',
    greeting: `Hi ${firstName(client.name)},`,
    intro: [
      `${contractor.name} marked your visit complete. If everything was done, please confirm it so ${sitter} can be paid.`,
      ...(last ? ["If you don't confirm, your payment is released automatically about 24 hours after this email."] : []),
    ],
    card: [visitBlock(booking), { kind: 'rows', rows: [{ label: 'With', value: contractor.name }] }, ownerPrice(booking, services, 'Total')],
    action: { label: 'Confirm and release payment', path: completionUrl, note: `This charges your card ${total}.` },
    link: { label: 'Look at the booking first', path: paths.booking(booking.id) },
    after: [{ kind: 'note', title: "Something wasn't right?", text: "Don't confirm yet. Reply to this email or call us first." }],
    reason: REASON.owner,
  })
}
