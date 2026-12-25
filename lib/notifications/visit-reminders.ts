import { doc, updateDoc } from 'firebase/firestore'
import { db } from '@/firebase'
import { today } from '@/lib/booking/calendar'
import { calendarDay } from '@/lib/booking/pricing'
import { sendVisitReminders } from '@/lib/email/notifications'
import { getAllBookings } from '@/lib/firebase/bookings'
import { getClientProfile } from '@/lib/firebase/client'
import { getContractorProfile } from '@/lib/firebase/contractors'
import { getAllPlatformServices } from '@/lib/firebase/services'
import type { Booking } from '@/types/booking'

export type ReminderKind = 'week' | 'day'

const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)

/**
 * Which reminder a booking is due today, if any: one about a week before and one the
 * day before. Days are New York days. A run that was missed is caught up, and a visit
 * booked inside the week skips that reminder, because they only just confirmed it.
 */
export function dueReminder(booking: Booking, now: number): { kind: ReminderKind; daysAway: number } | null {
  if (booking.status !== 'approved' || booking.contractorCompleted) return null
  const start = calendarDay(booking.startDate || '')
  if (!start) return null
  const daysAway = daysBetween(today(now), start)
  // Kept by start day, so a visit moved to other dates is reminded again.
  const sent = (kind: ReminderKind) => booking.visitReminders?.[kind] === start
  const booked = calendarDay(booking.createdAt || '')
  const bookedAhead = booked ? daysBetween(booked, start) : Infinity
  if (daysAway === 1 && bookedAhead > 1 && !sent('day')) return { kind: 'day', daysAway }
  if (daysAway > 1 && daysAway <= 7 && bookedAhead > 7 && !sent('week')) return { kind: 'week', daysAway }
  return null
}

export async function sendDueVisitReminders(now = Date.now()) {
  const due = (await getAllBookings()).flatMap((booking) => {
    const reminder = dueReminder(booking, now)
    return reminder ? [{ booking, ...reminder }] : []
  })
  const services = due.length ? await getAllPlatformServices() : []
  const summary = { due: due.length, sent: 0, failed: [] as string[] }

  for (const { booking, kind, daysAway } of due) {
    try {
      const [client, contractor] = await Promise.all([getClientProfile(booking.clientId), getContractorProfile(booking.contractorId)])
      if (!client || !contractor || !(await sendVisitReminders(booking, client, contractor, services, daysAway))) {
        summary.failed.push(booking.id)
        continue
      }
      await updateDoc(doc(db, 'bookings', booking.id), { [`visitReminders.${kind}`]: calendarDay(booking.startDate) })
      summary.sent += 1
    } catch (error) {
      console.error(`[visit-reminders] ${booking.id}:`, error)
      summary.failed.push(booking.id)
    }
  }
  return summary
}
