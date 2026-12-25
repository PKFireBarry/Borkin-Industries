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
