// The facts about a booking that emails show: when it is, what it costs the pet
// owner, and what the sitter earns. Worked out here once, the way the app does it.
import { BUSINESS_TIME_ZONE, bookingDays, calendarDay, rateText, serviceTotal, serviceUnits } from '@/lib/booking/pricing'
import { newYorkTime } from '@/lib/booking/calendar'
import { stayExtrasNote } from '@/lib/booking/stay-extras'
import { sitterEarnings } from '@/lib/booking/earnings'
import type { Booking } from '@/types/booking'
import type { PlatformService } from '@/types/service'
import type { Block, PriceLine } from './layout'

type Dates = { startDate: string; endDate: string; time?: { startTime?: string; endTime?: string } }
type BookedService = NonNullable<Booking['services']>[number]

const inNewYork = (options: Intl.DateTimeFormatOptions) => (value: string | number) =>
  new Date(value).toLocaleString('en-US', { timeZone: BUSINESS_TIME_ZONE, ...options })
const longDay = inNewYork({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
const shortDay = inNewYork({ weekday: 'short', month: 'short', day: 'numeric' })
const month = inNewYork({ month: 'short' })
const dayNumber = inNewYork({ day: 'numeric' })
const clockText = inNewYork({ hour: 'numeric', minute: '2-digit', hour12: true })

/** When a message was sent, in New York time. */
export const formatSentTime = inNewYork({ dateStyle: 'medium', timeStyle: 'short' })

/** Start and end as moments with their clock times. A bare date takes the booked time, or shows none. */
function visitTimes(booking: Dates) {
  if (!calendarDay(booking.startDate || '') || !calendarDay(booking.endDate || '')) return null
  const side = (value: string, time?: string) => {
    const bare = /^\d{4}-\d{2}-\d{2}$/.test(value)
    const at = bare || time ? newYorkTime(calendarDay(value), time || '12:00') : value
    return { at, clock: bare && !time ? '' : clockText(at) }
  }
  const start = side(booking.startDate, booking.time?.startTime)
  const end = side(booking.endDate, booking.time?.endTime)
  return { start, end, oneDay: longDay(start.at) === longDay(end.at) }
}

/** A visit's dates and times in New York time, one line each. */
export function visitLines(booking: Dates): string[] {
  const visit = visitTimes(booking)
  if (!visit) return ['Date not set']
  const { start, end, oneDay } = visit
  if (oneDay) return [longDay(start.at), ...(start.clock && end.clock ? [`${start.clock} to ${end.clock}`] : [])]
  const line = (day: string, clock: string) => (clock ? `${day}, ${clock}` : day)
  return [line(shortDay(start.at), start.clock), `to ${line(shortDay(end.at), end.clock)}`]
}

/** "Dec 28" or "Dec 28 to 30", for subject lines. */
export function shortDates(booking: Dates): string {
  const visit = visitTimes(booking)
  if (!visit) return ''
  const first = `${month(visit.start.at)} ${dayNumber(visit.start.at)}`
  if (visit.oneDay) return first
  const sameMonth = month(visit.start.at) === month(visit.end.at)
  return `${first} to ${sameMonth ? '' : `${month(visit.end.at)} `}${dayNumber(visit.end.at)}`
}

export function visitBlock(booking: Dates): Block {
  const visit = visitTimes(booking)
  return {
    kind: 'visit',
    month: visit ? month(visit.start.at).toUpperCase() : 'DATE',
    day: visit ? dayNumber(visit.start.at) : '?',
    lines: visitLines(booking),
  }
}

export const money = (dollars: number) => `$${dollars.toFixed(2)}`
const cents = (dollars: number) => Math.round(dollars * 100)

export const serviceName = (s: { serviceId: string; name?: string }, services: PlatformService[]) =>
  services.find((p) => p.id === s.serviceId)?.name || s.name || s.serviceId

export const serviceNames = (booking: Booking, services: PlatformService[]) =>
  (booking.services || []).map((s) => serviceName(s, services)).join(', ') || 'Pet care visit'

/** For the sitter: a bath or nail trim booked with an overnight stay has no time of its own. */
export function stayExtras(booking: Booking, services: PlatformService[]): Block[] {
  const text = stayExtrasNote((booking.services || []).map((s) => ({ name: serviceName(s, services) })))
  return text ? [{ kind: 'note', title: 'During the stay', text }] : []
}

/** Every service with its rate and how many days or nights it is charged for. */
export function serviceLines(booked: BookedService[] | undefined, booking: Booking, services: PlatformService[]): PriceLine[] {
  const days = booking.numberOfDays || bookingDays(booking.startDate, booking.endDate) || 1
  return (booked || []).map((s) => ({
    name: serviceName(s, services),
    detail: s.paymentType === 'one_time' ? undefined : rateText(s, days).split(' = ')[0],
    amount: money((s.price * serviceUnits(s, days)) / 100),
  }))
}

/** The services, less any coupon. Null when the lines would not add up to the amount on record. */
function pricedServices(booking: Booking, services: PlatformService[], base: number): PriceLine[] | null {
  const days = booking.numberOfDays || bookingDays(booking.startDate, booking.endDate) || 1
  const off = serviceTotal(booking.services || [], days) - cents(base)
  if (!booking.services?.length || (off !== 0 && !(booking.couponCode && off > 0))) return null
  const lines = serviceLines(booking.services, booking, services)
  if (off > 0) lines.push({ name: `Coupon ${booking.couponCode}`, amount: `-${money(off / 100)}`, quiet: true })
  return lines
}

/** What the pet owner pays: services, the 5% platform fee and the card processing fee. */
export function ownerPrice(booking: Booking, services: PlatformService[], totalLabel: string, title = 'Price'): Block {
  const total = { label: totalLabel, amount: money(booking.paymentAmount || 0) }
  const base = booking.baseServiceAmount
  // Older bookings hold only a total, so no fee lines are made up for them.
  if (typeof base !== 'number') return { kind: 'prices', title, lines: [{ name: serviceNames(booking, services), amount: '' }], total }
  const platform = booking.platformFee || 0
  const processing = (cents(booking.paymentAmount || 0) - cents(base) - cents(platform)) / 100
  const fees: PriceLine[] = processing >= 0
    ? [
        { name: 'Platform fee (5%)', amount: money(platform), quiet: true },
        { name: 'Card processing fee', amount: money(processing), quiet: true },
      ]
    : []
  const lines = pricedServices(booking, services, base) || [{ name: serviceNames(booking, services), amount: money(base) }]
  return { kind: 'prices', title, lines: [...lines, ...fees], total }
}

/** What the sitter earns. Sitters never see the owner's total or fees. */
export function sitterPrice(booking: Booking, services: PlatformService[], totalLabel = 'You earn'): Block {
  const earns = sitterEarnings(booking)
  const lines = pricedServices(booking, services, earns) || [{ name: serviceNames(booking, services), amount: '' }]
  return { kind: 'prices', title: 'Services', lines, total: { label: totalLabel, amount: money(earns) } }
}

/** Phone, email and address rows, leaving out what someone has not filled in. */
export function contactRows(person: { phone?: string; email?: string; address?: string; city?: string; state?: string; postalCode?: string }, withAddress = false) {
  const place = withAddress ? [person.address, person.city, [person.state, person.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', ') : ''
  return [
    ...(person.phone ? [{ label: 'Phone', value: person.phone, href: `tel:${person.phone.replace(/[^\d+]/g, '')}` }] : []),
    ...(person.email ? [{ label: 'Email', value: person.email, href: `mailto:${person.email}` }] : []),
    ...(place ? [{ label: 'Where', value: place }] : []),
  ]
}

// The page each button opens. Signed-out people sign in first and then land there.
const id = (value: string) => encodeURIComponent(value)
export const paths = {
  booking: (bookingId: string) => `/dashboard/bookings?bookingId=${id(bookingId)}`,
  gig: (bookingId: string) => `/dashboard/contractor/gigs?detail=${id(bookingId)}`,
  gigs: '/dashboard/contractor/gigs',
  availability: '/dashboard/contractor/availability',
  chat: (bookingId: string) => `/dashboard/messages/${id(bookingId)}`,
  sitters: '/dashboard/contractors',
  sitter: (contractorId: string) => `/dashboard/contractors?contractorId=${id(contractorId)}`,
  ownerCards: '/dashboard/payments',
  sitterPayments: '/dashboard/contractor/payments',
}

export const REASON = {
  owner: 'You got this because you have a booking with Borkin Industries.',
  sitter: 'You got this because you take gigs with Borkin Industries.',
}
