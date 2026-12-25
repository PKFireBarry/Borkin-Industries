import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { PlatformService } from '@/types/service'
import { buildEmail, firstName, type Email } from '../layout'
import { sitterEarnings } from '@/lib/booking/earnings'
import { REASON, money, paths, serviceNames, shortDates, visitBlock } from '../utils'

/** To the sitter: the pet owner's payment has gone through. */
export function createPaymentReleasedContractorEmail(booking: Booking, client: Client | null, contractor: Contractor, services: PlatformService[]): Email {
  const owner = client?.name || 'your client'
  const amount = money(sitterEarnings(booking))
  return buildEmail({
    subject: `You've been paid ${amount} for ${owner}'s booking`,
    preview: `Your payment for ${shortDates(booking) || 'the visit'} was released.`,
    tone: 'mint',
    icon: 'paid',
    heading: "You've been paid!",
    greeting: `Hi ${firstName(contractor.name)},`,
    intro: [`Your payment for ${owner}'s booking has been released.`],
    card: [
      { kind: 'amount', amount, label: 'Your earnings' },
      visitBlock(booking),
      { kind: 'rows', rows: [...(client?.name ? [{ label: 'For', value: client.name }] : []), { label: 'Service', value: serviceNames(booking, services) }] },
    ],
    action: {
      label: 'See my payments',
      path: paths.sitterPayments,
      note: 'The money goes to your Stripe account first. Stripe then sends it to your bank on your payout schedule.',
    },
    reason: REASON.sitter,
  })
}
