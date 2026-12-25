import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { PlatformService } from '@/types/service'
import { buildEmail, firstName, type Email } from '../layout'
import { REASON, money, ownerPrice, paths, shortDates, visitBlock } from '../utils'

const FAILURES: Array<[string, string]> = [
  ['insufficient_funds', "Your card didn't have enough funds."],
  ['expired', 'Your card has expired.'],
  ['declined', 'Your bank declined the card.'],
  ['invalid', "The card details didn't look right."],
]

/** To the pet owner: their card could not be charged. Nothing in the app sends this yet. */
export function createPaymentFailureEmail(
  booking: Booking,
  client: Client,
  contractor: Contractor,
  services: PlatformService[],
  failureReason?: string
): Email {
  const sitter = firstName(contractor.name)
  const why = FAILURES.find(([word]) => failureReason?.toLowerCase().includes(word))?.[1] || "The card couldn't be charged."
  return buildEmail({
    subject: `Your payment to ${contractor.name} didn't go through`,
    preview: `${why} Please check your card and try again.`,
    tone: 'pink',
    icon: 'card',
    heading: "Your payment didn't go through",
    greeting: `Hi ${firstName(client.name)},`,
    intro: [`We tried to charge ${money(booking.paymentAmount || 0)} for your visit with ${contractor.name}. ${why} ${sitter} hasn't been paid yet.`],
    card: [visitBlock(booking), { kind: 'rows', rows: [{ label: 'With', value: contractor.name }] }, ownerPrice(booking, services, 'Still to pay')],
    action: { label: 'Check my card', path: paths.ownerCards },
    link: { label: 'Open the booking', path: paths.booking(booking.id) },
    after: [
      {
        kind: 'steps',
        title: 'How to fix it',
        items: ['Check that your card has enough funds and hasn\'t expired, or add another one.', 'Open your booking and release the payment again.', 'If it still fails, call your bank or call us.'],
      },
    ],
    reason: REASON.owner,
  })
}
