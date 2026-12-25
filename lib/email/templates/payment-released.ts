import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { PlatformService } from '@/types/service'
import { sitterEarnings } from '@/lib/booking/earnings'
import { getBaseAppUrl } from '@/lib/utils'
import { createEmailTemplate, formatBookingDateRange } from '../utils'

// CONTRACTOR: the pet owner's payment has gone through
export function createPaymentReleasedContractorEmail(
  booking: Booking,
  client: Client | null,
  contractor: Contractor,
  services: PlatformService[]
): { subject: string; html: string; text: string } {
  const owner = client?.name || 'your client'
  const amount = `$${sitterEarnings(booking).toFixed(2)}`
  const dates = formatBookingDateRange(booking)
  const names = (booking.services || [])
    .map((s) => services.find((p) => p.id === s.serviceId)?.name || s.name || s.serviceId)
    .join(', ')
  const paymentsUrl = `${getBaseAppUrl()}/dashboard/contractor/payments`

  const content = `
    <p style="color: #374151; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
      Hi ${contractor.name},
    </p>

    <p style="color: #374151; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
      Your payment for ${owner}'s booking has been released.
    </p>

    <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10b981;">
      <p style="color: #065f46; margin: 0 0 12px 0; font-size: 28px; font-weight: bold;">${amount}</p>
      <strong style="color: #065f46;">Pet owner:</strong> ${owner}<br>
      ${names ? `<strong style="color: #065f46;">Services:</strong> ${names}<br>` : ''}
      <strong style="color: #065f46;">Service date:</strong> ${dates}
    </div>

    <p style="color: #374151; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
      The money goes to your Stripe account first. Stripe then sends it to your bank on your payout schedule.
    </p>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${paymentsUrl}"
         style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; display: inline-block;">
        View Your Payments
      </a>
    </div>
  `

  const text = `
Hi ${contractor.name},

Your payment for ${owner}'s booking has been released.

Amount: ${amount}
Pet owner: ${owner}
${names ? `Services: ${names}\n` : ''}Service date: ${dates}

The money goes to your Stripe account first. Stripe then sends it to your bank on your payout schedule.

View your payments: ${paymentsUrl}

Best regards,
The Borkin Industries Team
  `

  return {
    subject: `You've been paid ${amount} for ${owner}'s booking`,
    html: createEmailTemplate(content, 'Payment Released'),
    text,
  }
}
