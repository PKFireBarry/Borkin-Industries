// The demo can't wait for real days to pass, so it moves bookings back in time.
import { visitStart } from '@/lib/booking/visit-start'
import { BUSINESS_TIME_ZONE } from '@/lib/booking/pricing'
import { allDocs, putDoc } from './store'

const DAY = 86_400_000
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const STAMPS = ['startDate', 'endDate', 'createdAt', 'contractorCompletedAt', 'lastReminderSentAt'] as const

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: BUSINESS_TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

export interface OpenVisit {
  id: string
  label: string
  start: number
  status: string
}

const isOpen = (b: any) => (b.status === 'pending' || b.status === 'approved') && b.paymentStatus === 'pending'

/** Bookings still waiting on a visit or a payment, soonest first. */
export async function openVisits(): Promise<OpenVisit[]> {
  const found: OpenVisit[] = []
  for (const [path, booking] of await allDocs()) {
    const [collection, id, more] = path.split('/')
    if (collection !== 'bookings' || more || !isOpen(booking)) continue
    const start = visitStart(booking)?.getTime() || 0
    const names = (booking.services || []).map((s: any) => s.name || s.serviceId).join(' + ') || 'Visit'
    found.push({ id, label: names, start, status: booking.status })
  }
  return found.sort((a, b) => a.start - b.start)
}

const shiftDay = (date: string, days: number) => new Date(Date.parse(`${date}T12:00:00Z`) + days * DAY).toISOString().slice(0, 10)

function shiftStamp(value: unknown, by: number) {
  if (typeof value !== 'string' || !value) return value
  if (DATE_ONLY.test(value)) return shiftDay(value, Math.round(by / DAY))
  const time = Date.parse(value)
  return Number.isNaN(time) ? value : new Date(time + by).toISOString()
}

/** The sitter's blocked days move with the booking that blocked them. */
function shiftCalendar(contractor: any, booking: any, days: number) {
  const first = String(booking.startDate || '').slice(0, 10)
  const last = String(booking.endDate || '').slice(0, 10)
  const theirs = (date: string) => date >= first && date <= last
  const availability = contractor?.availability
  if (!availability || !days) return
  availability.dailyAvailability = (availability.dailyAvailability || []).map((d: any) => (theirs(d.date) ? { ...d, date: shiftDay(d.date, days) } : d))
  availability.unavailableDates = (availability.unavailableDates || []).map((d: string) => (theirs(d) ? shiftDay(d, days) : d))
}

async function move(ids: string[], delta: (booking: any) => number) {
  const docs = await allDocs()
  const contractors = new Map<string, any>()
  for (const id of ids) {
    const booking = docs.get(`bookings/${id}`)
    if (!booking) continue
    const by = delta(booking)
    const path = `contractors/${booking.contractorId}`
    const contractor = contractors.get(path) || structuredClone(docs.get(path))
    if (contractor?.availability) {
      shiftCalendar(contractor, booking, Math.round(by / DAY))
      contractors.set(path, contractor)
    }
    const next = { ...booking }
    for (const field of STAMPS) if (next[field]) next[field] = shiftStamp(next[field], by)
    if (by % DAY !== 0 && next.time) {
      // The booked times follow the new start.
      const start = new Date(next.startDate)
      const end = new Date(next.endDate)
      next.time = { startTime: clock.format(start), endTime: DATE_ONLY.test(booking.endDate) ? next.time.endTime : clock.format(end) }
    }
    await putDoc(`bookings/${id}`, next)
  }
  for (const [path, contractor] of contractors) await putDoc(path, contractor)
}

/** Moves one visit so that it began five minutes ago, keeping its length. */
export async function startVisitNow(id: string) {
  await move([id], (booking) => {
    // Bare dates from an edit are turned into times first.
    const start = visitStart(booking)!.getTime()
    if (DATE_ONLY.test(booking.startDate)) {
      booking.startDate = new Date(start).toISOString()
      const end = visitStart({ startDate: booking.endDate, time: { startTime: booking.time?.endTime } })
      if (end) booking.endDate = end.toISOString()
    }
    return Date.now() - 5 * 60_000 - start
  })
}

/** As if this many days had gone by for every open booking. */
export async function jumpAhead(days: number) {
  await move((await openVisits()).map((v) => v.id), () => -days * DAY)
}
