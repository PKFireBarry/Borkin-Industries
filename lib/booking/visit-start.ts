// When a visit begins. A sitter can't mark it complete before then: the screen
// disables the button and the server refuses the request.
import { BUSINESS_TIME_ZONE } from './pricing'

type Visit = { startDate?: string; time?: { startTime?: string } | null }

/** The business time zone's offset from UTC at a moment, in milliseconds. */
export function zoneOffset(at: number) {
  const wall = new Intl.DateTimeFormat('sv-SE', {
    timeZone: BUSINESS_TIME_ZONE,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(at))
  return Date.parse(`${wall.replace(' ', 'T')}Z`) - Math.floor(at / 1000) * 1000
}

/** A timestamp is used as it is. A bare date takes the booked start time, in the business's zone. */
export function visitStart(booking: Visit): Date | null {
  const raw = booking.startDate || ''
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw)
  if (!dateOnly) {
    const exact = new Date(raw)
    return raw && !Number.isNaN(exact.getTime()) ? exact : null
  }
  const time = /^\d{1,2}:\d{2}$/.test(booking.time?.startTime || '') ? booking.time!.startTime! : '00:00'
  const wall = Date.parse(`${raw}T${time.padStart(5, '0')}:00Z`)
  return Number.isNaN(wall) ? null : new Date(wall - zoneOffset(wall - zoneOffset(wall)))
}

/** A booking with no readable date is not held back. */
export function visitHasStarted(booking: Visit, now = Date.now()): boolean {
  const start = visitStart(booking)
  return !start || start.getTime() <= now
}
