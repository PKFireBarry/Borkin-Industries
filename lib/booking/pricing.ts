// What a booking costs. Used by the screens to show a price and by the server to
// set it: the server's figure is the one charged.
import { calculatePlatformFee, calculateStripeFee } from '@/lib/utils'

/** The business counts days in its own time zone, so an evening start stays on its own day. */
export const BUSINESS_TIME_ZONE = 'America/New_York'

const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** A yyyy-mm-dd date stays as written; a timestamp becomes the business's calendar day. */
export function calendarDay(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : dayFormat.format(date)
}

/** Days touched by a booking, counting both ends. 0 when the dates are missing or backwards. */
export function bookingDays(start: string, end: string): number {
  const first = Date.parse(`${calendarDay(start || '')}T00:00:00Z`)
  const last = Date.parse(`${calendarDay(end || '')}T00:00:00Z`)
  if (Number.isNaN(first) || Number.isNaN(last) || last < first) return 0
  return Math.round((last - first) / 86_400_000) + 1
}

export interface PricedService {
  price: number // cents
  paymentType: 'one_time' | 'daily'
  /** Set on overnight stays. Bookings priced before this carry none and stay per day. */
  unit?: 'night'
}

export const isOvernightName = (name?: string) => /overnight|stay/i.test(name || '')

/** Dec 29 to 31 is 2 nights. A booking that starts and ends on one day is 1. */
export const bookingNights = (days: number) => (days > 0 ? Math.max(1, days - 1) : 0)

/** Marks a service to be billed per night when it is an overnight stay. */
export function withUnit<T extends { paymentType: 'one_time' | 'daily'; name?: string; unit?: 'night' }>(service: T): T {
  const { unit: _old, ...rest } = service
  const night = service.paymentType === 'daily' && isOvernightName(service.name)
  return (night ? { ...rest, unit: 'night' } : rest) as T
}

const isNightly = (s: { paymentType?: string; unit?: string }) => s.paymentType !== 'one_time' && s.unit === 'night'

/** How many times a service's price is charged. */
export function serviceUnits(s: { paymentType?: string; unit?: string }, days: number): number {
  if (s.paymentType === 'one_time') return 1
  return isNightly(s) ? bookingNights(days) : days
}

/** True when every repeating service on the booking is billed per night. */
export function allNightly(services: { paymentType?: string; unit?: string }[] = []): boolean {
  const repeating = services.filter((s) => s.paymentType !== 'one_time')
  return repeating.length > 0 && repeating.every(isNightly)
}

/** The count a fixed per-day coupon is multiplied by: nights for an overnight-only booking. */
export function billedUnits(services: { paymentType?: string; unit?: string }[], days: number): number {
  return allNightly(services) ? bookingNights(days) : days
}

/** "2 nights" or "3 days". */
export function durationText(services: { paymentType?: string; unit?: string }[] | undefined, days: number): string {
  const nightly = allNightly(services)
  const count = nightly ? bookingNights(days) : days
  return `${count} ${nightly ? 'night' : 'day'}${count === 1 ? '' : 's'}`
}

export function rateSuffix(s: { paymentType?: string; unit?: string }): '' | '/day' | '/night' {
  if (s.paymentType === 'one_time' || !s.paymentType) return ''
  return s.unit === 'night' ? '/night' : '/day'
}

/** "$65.00/night × 2 nights = $130.00" */
export function rateText(s: { price: number; paymentType?: string; unit?: string }, days: number): string {
  const money = (cents: number) => `$${(cents / 100).toFixed(2)}`
  if (s.paymentType === 'one_time') return money(s.price)
  const word = isNightly(s) ? 'night' : 'day'
  const count = serviceUnits(s, days > 0 ? days : 1)
  return `${money(s.price)}/${word} × ${count} ${word}${count === 1 ? '' : 's'} = ${money(s.price * count)}`
}

/** The sitter's money for the services, in cents. */
export function serviceTotal(services: PricedService[], days: number): number {
  return services.reduce((sum, s) => sum + s.price * serviceUnits(s, days), 0)
}

/** A fixed-price coupon sets a price per day; a percentage one takes money off. */
export function applyCoupon(baseCents: number, days: number, coupon?: { type: string; value: number } | null): number {
  if (!coupon) return baseCents
  if (coupon.type === 'fixed_price') return Math.round(coupon.value * 100) * days
  if (coupon.type === 'percentage') return Math.max(0, Math.round(baseCents * (1 - coupon.value / 100)))
  return baseCents
}

/** The sitter gets the base; the pet owner also pays the platform and card fees. */
export function priceWithFees(baseCents: number) {
  return {
    base: baseCents,
    platformFee: calculatePlatformFee(baseCents),
    stripeFee: calculateStripeFee(baseCents),
    // Rounded once, so it matches the total the screens show.
    total: Math.round(baseCents + baseCents * 0.05 + baseCents * 0.029 + 30),
  }
}

/**
 * The price after the booking's coupon, when someone re-prices it. A coupon that has
 * since been deleted keeps the amount it was already taking off.
 */
export function discountedBase(
  originalCents: number,
  days: number,
  coupon: { type: string; value: number } | null | undefined,
  booked: { couponCode?: string; couponDiscount?: number },
): number {
  if (!booked.couponCode) return originalCents
  if (coupon) return applyCoupon(originalCents, days, coupon)
  return Math.max(0, originalCents - Math.round((booked.couponDiscount || 0) * 100))
}
