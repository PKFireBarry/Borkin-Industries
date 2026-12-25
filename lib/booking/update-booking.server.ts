// An owner changing their booking. The server prices it, moves the card hold to
// match, and only then writes the record.
import Stripe from 'stripe'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from '@/firebase'
import { removeBookingFromCalendar } from '@/lib/firebase/contractors'
import type { Booking } from '@/types/booking'
import { newYorkTime, today } from './calendar'
import { calendarDay } from './pricing'
import { quoteBooking, QuoteError } from './quote.server'
import { visitStart } from './visit-start'

type BookingService = NonNullable<Booking['services']>[number]

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' })
const EDITABLE_HOLDS = ['requires_payment_method', 'requires_confirmation', 'requires_action']

export async function updateBooking(input: {
  booking: Booking
  newServices: BookingService[]
  newStartDate?: string
  newEndDate?: string
  newEndTime?: string
  /** undefined keeps the current coupon, null removes it. */
  couponCode?: string | null
  /** Work out the new price and change nothing. */
  preview?: boolean
}) {
  const { booking } = input
  if (booking.status === 'completed' || booking.status === 'cancelled') {
    throw new QuoteError('Cannot edit completed or cancelled bookings')
  }
  if (booking.status === 'approved' && (visitStart(booking)?.getTime() ?? 0) - Date.now() < 48 * 3_600_000) {
    throw new QuoteError('Approved bookings can only be edited up to 48 hours before the scheduled start date')
  }

  // Saved the way a new booking is: the chosen day and time in New York, as a moment.
  const firstDay = calendarDay(input.newStartDate || booking.startDate)
  const lastDay = calendarDay(input.newEndDate || booking.endDate)
  if (lastDay < firstDay) throw new QuoteError('End date cannot be before start date')
  if (lastDay < today()) throw new QuoteError('End date cannot be in the past')
  const endTime = input.newEndTime || booking.time?.endTime || ''
  const startDate = booking.time?.startTime ? newYorkTime(firstDay, booking.time.startTime) : firstDay
  const endDate = endTime ? newYorkTime(lastDay, endTime) : lastDay

  // Services can only change while the sitter has not yet accepted.
  const booked = booking.services || []
  const chosen = booking.status === 'pending' ? input.newServices : booked
  const quote = await quoteBooking({
    contractorId: booking.contractorId,
    serviceIds: chosen.map((s) => s.serviceId),
    startDate,
    endDate,
    couponCode: input.couponCode === undefined ? booking.couponCode : input.couponCode,
    booked,
    bookedCouponCode: booking.couponCode,
    bookedAt: typeof booking.createdAt === 'string' ? booking.createdAt : undefined,
  })

  if (input.preview) return { quote }

  // Move the card hold first: if it cannot move, the booking stays as it was.
  if (booking.paymentIntentId) {
    const intent = await stripe.paymentIntents.retrieve(booking.paymentIntentId)
    if (intent.amount !== quote.total) {
      if (!EDITABLE_HOLDS.includes(intent.status)) {
        throw new QuoteError("This booking's payment is already under way, so its price can't change. Cancel it and book again.")
      }
      await stripe.paymentIntents.update(booking.paymentIntentId, {
        amount: quote.total,
        transfer_data: { amount: quote.base },
        metadata: {
          ...intent.metadata,
          platformFee: String(quote.platformFee),
          estimatedStripeFee: String(quote.stripeFee),
          transferAmount: String(quote.base),
        },
      })
    }
  }

  const datesChanged =
    firstDay !== calendarDay(booking.startDate) ||
    lastDay !== calendarDay(booking.endDate) ||
    endTime !== (booking.time?.endTime || '')
  const statusReverted = datesChanged && booking.status === 'approved'
  if (statusReverted) {
    // The sitter accepted the old dates, so free them and ask again.
    await removeBookingFromCalendar(booking.contractorId, booking)
  }

  const bookingRef = doc(db, 'bookings', booking.id)
  await updateDoc(bookingRef, {
    services: quote.services,
    paymentAmount: quote.total / 100,
    baseServiceAmount: quote.base / 100,
    platformFee: quote.platformFee / 100,
    stripeFee: quote.stripeFee / 100,
    startDate,
    endDate,
    numberOfDays: quote.days,
    status: statusReverted ? 'pending' : booking.status,
    time: { ...(booking.time || {}), endTime },
    updatedAt: new Date().toISOString(),
    couponCode: quote.couponCode || '',
    couponDiscount: quote.couponDiscount / 100,
    originalPrice: quote.couponCode ? quote.originalBase / 100 : 0,
  })

  const updated = await getDoc(bookingRef)
  return { ...(updated.data() as Booking), id: updated.id, statusReverted }
}
