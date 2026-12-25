// Which calendar days a booking takes up. Bookings are saved as moments in UTC,
// where an evening in New York is already the next day, so every screen, calendar
// block and clash check works out the day here instead of cutting up the date.
import type { Availability, DayAvailability, TimeSlot } from '@/types/contractor'
import { calendarDay } from './pricing'
import { zoneOffset } from './visit-start'

const FULL_DAY: TimeSlot = { startTime: '00:00', endTime: '23:59' }

export interface Dates {
  startDate: string
  endDate: string
  time?: TimeSlot | null
}
/** One day's share of a booking. `slot` is null when it takes the whole day. */
export interface Block {
  date: string
  slot: TimeSlot | null
}
export type Calendar = Pick<Availability, 'unavailableDates' | 'dailyAvailability'>

/** Today's date where the business is. */
export const today = (now = Date.now()) => calendarDay(new Date(now).toISOString())

/** Every day from first to last, both included. */
export function dayList(first: string, last: string): string[] {
  const days: string[] = []
  const end = Date.parse(`${last}T00:00:00Z`)
  for (let at = Date.parse(`${first}T00:00:00Z`); at <= end; at += 86_400_000) {
    days.push(new Date(at).toISOString().slice(0, 10))
  }
  return days
}

/** The booking's day as a date the browser can format without moving it. */
export function localDay(value?: string | null): Date | null {
  const [y, m, d] = calendarDay(value || '').split('-').map(Number)
  return y ? new Date(y, m - 1, d) : null
}

/** A date and a clock time in New York, as a moment. */
export function newYorkTime(day: string, time: string): string {
  const wall = Date.parse(`${day}T${time.padStart(5, '0')}:00Z`)
  return new Date(wall - zoneOffset(wall - zoneOffset(wall))).toISOString()
}

/** Start and end of a visit as Google Calendar writes them. Empty when a date is missing. */
export function googleDates(booking: { startDate?: string; endDate?: string; time?: Partial<TimeSlot> | null }): string {
  const first = calendarDay(booking.startDate || '')
  let last = calendarDay(booking.endDate || '')
  if (!first || !last) return ''
  const start = booking.time?.startTime || '09:00'
  const end = booking.time?.endTime || '17:00'
  if (first === last && end < start) last = nextDay(first)
  const stamp = (day: string, time: string) => newYorkTime(day, time).replace(/[-:]/g, '').replace('.000', '')
  return `${stamp(first, start)}/${stamp(last, end)}`
}

const nextDay = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)

function blocksFor(days: string[], time?: TimeSlot | null): Block[] {
  if (!days.length) return []
  if (!time?.startTime || !time.endTime) return days.map((date) => ({ date, slot: null }))
  // Through the night: the evening, any whole days between, then the morning.
  if (time.startTime > time.endTime) {
    const all = days.length > 1 ? days : [days[0], nextDay(days[0])]
    return all.map((date, i) => ({
      date,
      slot:
        i === 0 ? { startTime: time.startTime, endTime: '23:59' }
        : i === all.length - 1 ? { startTime: '00:00', endTime: time.endTime }
        : null,
    }))
  }
  return days.map((date) => ({ date, slot: { startTime: time.startTime, endTime: time.endTime } }))
}

export const bookingBlocks = (b: Dates): Block[] =>
  blocksFor(dayList(calendarDay(b.startDate || ''), calendarDay(b.endDate || '')), b.time)

/** Whether a visit touches a day, counting the morning an overnight stay ends. */
export const bookingOnDay = (b: Dates, day: string) => bookingBlocks(b).some((block) => block.date === day)

/**
 * What an accepted booking used to put on the calendar: the UTC days. Those blocks
 * are still there for bookings accepted before this was fixed.
 */
export function oldBlocks(b: Dates): Block[] {
  const utcDay = (value: string) => {
    const at = new Date(value || '')
    return Number.isNaN(at.getTime()) ? '' : at.toISOString().slice(0, 10)
  }
  const days = dayList(utcDay(b.startDate), utcDay(b.endDate))
  if (days.length === 1 && b.time && b.time.startTime > b.time.endTime) return [{ date: days[0], slot: b.time }]
  return blocksFor(days, b.time)
}

const key = (b: Block) => `${b.date} ${b.slot ? `${b.slot.startTime}-${b.slot.endTime}` : 'all day'}`

const minutes = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}
/** Two clock ranges. One that ends before it starts runs past midnight. Touching ends don't clash. */
export function doTimeSlotsOverlap(a: TimeSlot, b: TimeSlot): boolean {
  const ranges = (s: TimeSlot) => {
    const [start, end] = [minutes(s.startTime), minutes(s.endTime)]
    return end > start ? [[start, end]] : [[start, 24 * 60], [0, end]]
  }
  return ranges(a).some(([s1, e1]) => ranges(b).some(([s2, e2]) => s1 < e2 && e1 > s2))
}

/** The parts of `b` that fall on top of `a`. */
export const overlapping = (a: Block[], b: Block[]): Block[] =>
  b.filter((y) => a.some((x) => x.date === y.date && doTimeSlotsOverlap(x.slot || FULL_DAY, y.slot || FULL_DAY)))

/**
 * Evening-to-morning times to suggest for an overnight stay, without those that fall
 * on something the sitter already has. A stay that would not end in the morning at the
 * services' own length is suggested at 12 hours.
 */
export function overnightTimes(first: string, last: string, serviceMinutes: number, taken: Block[]): TimeSlot[] {
  const clock = (at: number) => `${String(Math.floor(at / 60) % 24).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`
  return [17, 18, 19, 20, 21, 22].flatMap((hour) => {
    const start = hour * 60
    const end = start + serviceMinutes
    const endsInMorning = end > 24 * 60 && end < 36 * 60
    const slot = { startTime: clock(start), endTime: clock(endsInMorning ? end : start + 12 * 60) }
    const stay = blocksFor(dayList(first, last), slot)
    return overlapping(stay, taken).length ? [] : [slot]
  })
}

/** Everything a sitter's calendar holds as taken. */
export function calendarBlocks(calendar?: Calendar | null): Block[] {
  return [
    ...(calendar?.unavailableDates || []).map((date) => ({ date, slot: null })),
    ...(calendar?.dailyAvailability || []).flatMap((day): Block[] =>
      day.isFullyUnavailable
        ? [{ date: day.date, slot: null }]
        : (day.unavailableSlots || []).map((slot) => ({ date: day.date, slot })),
    ),
  ]
}

const words = (b: Block) => {
  const day = localDay(b.date)!.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  const clock = (t: string) => {
    const [h, m] = t.split(':').map(Number)
    return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
  }
  return b.slot ? `${day}, ${clock(b.slot.startTime)} to ${clock(b.slot.endTime)}` : `${day}, all day`
}

/** Why a sitter can't accept a booking, or null when they are free. */
export function acceptProblem(booking: Dates, accepted: Dates[], calendar?: Calendar | null): string | null {
  const wanted = bookingBlocks(booking)
  const visits = accepted.flatMap(bookingBlocks)
  const visit = overlapping(wanted, visits)[0]
  if (visit) return `You already have a gig at this time (${words(visit)}), so you can't accept this one.`

  // Blocks an older evening gig left on the wrong day don't count.
  const real = new Set(visits.map(key))
  const leftover = new Set(accepted.flatMap(oldBlocks).map(key).filter((k) => !real.has(k)))
  const blocked = overlapping(wanted, calendarBlocks(calendar).filter((b) => !leftover.has(key(b))))[0]
  if (blocked) return `Your calendar has this time blocked (${words(blocked)}). Free it on your Availability page to accept this gig.`
  return null
}

/** The calendar with an accepted booking on it. */
export function withBooking(calendar: Calendar | undefined, booking: Dates): Required<Calendar> {
  const dates = new Set(calendar?.unavailableDates || [])
  const days = new Map((calendar?.dailyAvailability || []).map((day) => [day.date, { ...day }]))
  const timed = Boolean(booking.time?.startTime && booking.time.endTime)
  for (const { date, slot } of bookingBlocks(booking)) {
    if (!timed) {
      dates.add(date)
      continue
    }
    const day: DayAvailability = days.get(date) || { date, isFullyUnavailable: false, unavailableSlots: [] }
    const slots = day.unavailableSlots || []
    if (!slot) days.set(date, { ...day, isFullyUnavailable: true, unavailableSlots: slots })
    else if (!day.isFullyUnavailable && !slots.some((s) => doTimeSlotsOverlap(s, slot))) {
      days.set(date, {
        ...day,
        unavailableSlots: [...slots, slot].sort((a, b) => a.startTime.localeCompare(b.startTime)),
      })
    }
  }
  return { unavailableDates: [...dates], dailyAvailability: [...days.values()] }
}

/**
 * The calendar with a cancelled booking taken off, along with any block it left on
 * the wrong day. Blocks that the sitter's other bookings need stay.
 */
export function withoutBooking(calendar: Calendar | undefined, booking: Dates, others: Dates[]): Required<Calendar> {
  const needed = new Set(others.flatMap(bookingBlocks).map(key))
  const gone = [...bookingBlocks(booking), ...oldBlocks(booking)].filter((b) => !needed.has(key(b)))
  const goneKeys = new Set(gone.map(key))
  const allDay = new Set(gone.filter((b) => !b.slot).map((b) => b.date))
  const touched = new Set(gone.map((b) => b.date))

  const dailyAvailability = (calendar?.dailyAvailability || []).flatMap((day): DayAvailability[] => {
    if (!touched.has(day.date)) return [day]
    const next: DayAvailability = {
      ...day,
      isFullyUnavailable: Boolean(day.isFullyUnavailable) && !allDay.has(day.date),
      unavailableSlots: (day.unavailableSlots || []).filter((slot) => !goneKeys.has(key({ date: day.date, slot }))),
    }
    const empty = !next.isFullyUnavailable && !next.unavailableSlots!.length && !next.availableSlots?.length
    return empty ? [] : [next]
  })
  const timed = Boolean(booking.time?.startTime && booking.time.endTime)
  const unavailableDates = (calendar?.unavailableDates || []).filter((date) => timed || !allDay.has(date))
  return { unavailableDates, dailyAvailability }
}

/** Whether two calendars hold the same blocks. */
export const sameCalendar = (a?: Calendar | null, b?: Calendar | null) =>
  calendarBlocks(a).map(key).sort().join() === calendarBlocks(b).map(key).sort().join()

/**
 * One-time repair: moves blocks that older evening gigs left on the wrong day to
 * the right one. Only gigs that end today or later are looked at, and the sitter's
 * own blocks stay. Returns null when the calendar is already right.
 */
export function repairedCalendar(calendar: Calendar | undefined, accepted: Dates[], from = today()) {
  const right = new Set(accepted.flatMap(bookingBlocks).map(key))
  const present = new Set(calendarBlocks(calendar).map(key))
  const wrong = accepted.filter((b) => {
    const [real, old] = [bookingBlocks(b), oldBlocks(b)]
    const realKeys = new Set(real.map(key))
    const left = old.filter((block) => present.has(key(block)))
    return (
      [...real, ...old].some((block) => block.date >= from) &&
      old.some((block) => !realKeys.has(key(block))) &&
      left.length > 0 &&
      (left.some((block) => !right.has(key(block))) || real.some((block) => !present.has(key(block))))
    )
  })
  let next: Calendar | undefined = calendar
  for (const b of wrong) next = withoutBooking(next, b, accepted)
  for (const b of wrong) next = withBooking(next, b)

  const before = calendarBlocks(calendar)
  const after = calendarBlocks(next)
  const beforeKeys = new Set(before.map(key))
  const afterKeys = new Set(after.map(key))
  const freed = before.filter((b) => !afterKeys.has(key(b))).map(words)
  const blocked = after.filter((b) => !beforeKeys.has(key(b))).map(words)
  const why = wrong.map((b) => `The gig on ${words(bookingBlocks(b)[0])} was blocked a day late`)
  return freed.length || blocked.length ? { next: next as Required<Calendar>, freed, blocked, why } : null
}
