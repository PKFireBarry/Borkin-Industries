import { today } from '@/lib/booking/calendar'
import { calendarDay } from '@/lib/booking/pricing'
import type { Booking } from '@/types/booking'

/**
 * Decides what the daily run may do with a booking the contractor marked done.
 *
 * Nothing is charged or emailed until AUTO_RELEASE_FROM is set, and a booking
 * marked done before that date is never touched by the run. To include older
 * bookings, move the date back.
 */
const HOUR_MS = 60 * 60 * 1000
const REMIND_AFTER_MS = 24 * HOUR_MS
const RELEASE_AFTER_MS = 48 * HOUR_MS
// A little under a day, so a run that starts a few minutes early still counts.
const MIN_NOTICE_MS = 23 * HOUR_MS
const MAX_REMINDERS = 2

export type Decision =
  | { action: 'release' }
  | { action: 'remind'; reminderNumber: number }
  | { action: 'wait' }
  | { action: 'hold'; reason: string }

/** A date such as 2026-12-24. Anything else leaves auto-release switched off. */
export function readStartDate(value: string | undefined): number | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}/.test(value.trim())) return null
  const time = Date.parse(value.trim())
  return Number.isNaN(time) ? null : time
}

function serviceDayIsOver(endDate: string | undefined, now: number) {
  const day = calendarDay(endDate || '')
  return day !== '' && today(now) > day
}

export function decideAutoRelease(booking: Booking, now: number, startAt: number | null): Decision {
  if (startAt === null) return { action: 'hold', reason: 'switched-off' }

  const completedAt = Date.parse(booking.contractorCompletedAt || '')
  if (Number.isNaN(completedAt)) return { action: 'hold', reason: 'no-completion-time' }
  if (completedAt < startAt) return { action: 'hold', reason: 'marked-done-before-start-date' }
  if (booking.autoReleaseError) return { action: 'hold', reason: 'failed-before' }

  const elapsed = now - completedAt
  if (elapsed < REMIND_AFTER_MS) return { action: 'wait' }

  const sent = booking.completionRemindersSent || 0
  if (elapsed < RELEASE_AFTER_MS) {
    return sent < MAX_REMINDERS ? { action: 'remind', reminderNumber: sent + 1 } : { action: 'wait' }
  }

  // Never charge a client who has not been told, or was told only just now.
  if (sent < 1) return { action: 'remind', reminderNumber: 1 }
  const lastReminder = Date.parse(booking.lastReminderSentAt || '')
  if (Number.isNaN(lastReminder) || now - lastReminder < MIN_NOTICE_MS) return { action: 'wait' }

  if (!serviceDayIsOver(booking.endDate, now)) return { action: 'hold', reason: 'service-day-not-over' }
  return { action: 'release' }
}

/**
 * Editing a booking changes its price in the database but not in Stripe, so an
 * edited booking would be charged the old amount. Those are left for a person.
 */
export function checkPayment(booking: Booking, payment: { status: string; amount: number }): string | null {
  if (!['requires_payment_method', 'requires_confirmation', 'requires_capture'].includes(payment.status)) {
    return `stripe-status-${payment.status}`
  }
  if (payment.amount !== Math.round((booking.paymentAmount || 0) * 100)) return 'stripe-amount-differs'
  return null
}
