/** What the sitter is paid for a booking, in dollars. Every sitter screen uses this. */
export function sitterEarnings(booking: {
  netPayout?: number
  baseServiceAmount?: number
  paymentAmount?: number
  platformFee?: number
  stripeFee?: number
}): number {
  if (typeof booking.netPayout === 'number') return booking.netPayout
  if (typeof booking.baseServiceAmount === 'number') return booking.baseServiceAmount
  // Older bookings stored only what the pet owner paid, fees included.
  const total = booking.paymentAmount ?? 0
  if (!total) return 0
  const fees = (booking.platformFee ?? total * 0.05) + (booking.stripeFee ?? total * 0.029 + 0.3)
  return Math.max(0, Math.round((total - fees) * 100) / 100)
}

type Payable = { status?: string; paymentStatus?: string; contractorCompleted?: boolean; clientCompleted?: boolean }
const unpaid = (b: Payable) => b.paymentStatus !== 'paid' && b.paymentStatus !== 'cancelled' && b.status !== 'cancelled'

/** The sitter is done and the money hasn't come yet. */
export const waitingForPayment = (b: Payable) => unpaid(b) && (b.contractorCompleted === true || b.status === 'completed')
/** The pet owner still has to confirm the visit. */
export const waitingForOwner = (b: Payable) => waitingForPayment(b) && b.clientCompleted !== true && b.status !== 'completed'
/** The pet owner confirmed, but the payment hasn't gone through. */
export const waitingForRelease = (b: Payable) => waitingForPayment(b) && !waitingForOwner(b)
