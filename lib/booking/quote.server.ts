// Prices a booking from the sitter's own rates, never from amounts the browser sends.
import { getContractorServiceOfferings } from '@/lib/firebase/contractors'
import { getBookedCoupon, validateCoupon } from '@/lib/firebase/coupons'
import { getAllPlatformServices } from '@/lib/firebase/services'
import type { Booking } from '@/types/booking'

type BookingService = NonNullable<Booking['services']>[number]
import { applyCoupon, billedUnits, bookingDays, priceWithFees, serviceTotal, withUnit } from './pricing'

/** A problem the person can read and act on. */
export class QuoteError extends Error {}

export async function quoteBooking(input: {
  contractorId: string
  serviceIds: string[]
  startDate: string
  endDate: string
  couponCode?: string | null
  /** Services already on the booking keep the price they were booked at. */
  booked?: BookingService[]
  /** The coupon the booking already has, honoured even if it has since ended or been deleted. */
  bookedCouponCode?: string
  /** When the booking was made. */
  bookedAt?: string
}) {
  const days = bookingDays(input.startDate, input.endDate)
  if (days <= 0) throw new QuoteError('Please choose a start and end date.')
  const ids = [...new Set((input.serviceIds || []).filter((id) => typeof id === 'string' && id))]
  if (!ids.length) throw new QuoteError('Please choose at least one service.')

  const [offerings, platform] = await Promise.all([
    getContractorServiceOfferings(input.contractorId),
    getAllPlatformServices(),
  ])
  const names = new Map(platform.map((s) => [s.id, s.name]))

  const services: BookingService[] = ids.map((id) => {
    const booked = input.booked?.find((s) => s.serviceId === id)
    if (booked) return withUnit({ ...booked, name: booked.name || names.get(id) || id })
    const offering = offerings.find((o) => o.serviceId === id)
    if (!offering || !(offering.price > 0)) throw new QuoteError('That sitter no longer offers one of these services.')
    return withUnit<BookingService>({
      serviceId: id,
      price: offering.price,
      paymentType: offering.paymentType === 'one_time' ? 'one_time' : 'daily',
      name: names.get(id) || id,
    })
  })

  const originalBase = serviceTotal(services, days)
  let base = originalBase
  let couponCode: string | undefined
  if (input.couponCode) {
    const code = input.couponCode.trim().toUpperCase()
    let coupon = null
    if (input.bookedCouponCode && code === input.bookedCouponCode.toUpperCase()) {
      coupon = await getBookedCoupon(code, input.bookedAt)
      if (coupon?.contractorId && coupon.contractorId !== input.contractorId) coupon = null
    } else {
      const result = await validateCoupon(code, input.contractorId, originalBase)
      if (result.isValid) coupon = result.coupon || null
    }
    if (!coupon) throw new QuoteError('That coupon is no longer valid. Remove it and try again.')
    base = applyCoupon(originalBase, billedUnits(services, days), coupon)
    couponCode = coupon.code
  }
  if (base <= 0) throw new QuoteError('The total for these services must be more than zero.')

  return {
    services,
    days,
    originalBase,
    couponCode,
    couponDiscount: couponCode ? originalBase - base : 0,
    ...priceWithFees(base),
  }
}
