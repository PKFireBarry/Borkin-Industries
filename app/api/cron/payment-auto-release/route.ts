import { doc, updateDoc } from 'firebase/firestore'
import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { db } from '@/firebase'
import { getAllBookings } from '@/lib/firebase/bookings'
import { sendBookingCompletionReminder } from '@/lib/notifications/completion-reminders'
import { checkPayment, decideAutoRelease, readStartDate } from '@/lib/payments/auto-release'
import { captureBookingPayment } from '@/lib/stripe/capture-booking-payment'
import { ensureServerSession } from '@/lib/firebase/server-session'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' })

function isAuthorizedCronRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const expected = process.env.CRON_SECRET

  if (!expected) {
    return process.env.NODE_ENV !== 'production'
  }

  return authHeader === `Bearer ${expected}`
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'unknown-error'
}

export async function GET(request: NextRequest) {
  await ensureServerSession()
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const now = Date.now()
  const startAt = readStartDate(process.env.AUTO_RELEASE_FROM)
  // ?preview=1 lists what would happen and changes nothing.
  const preview = startAt === null || request.nextUrl.searchParams.get('preview') === '1'
  const summary = {
    mode: startAt === null ? 'off' : preview ? 'preview' : 'on',
    scanned: 0,
    remindersSent: 0,
    autoReleased: 0,
    skipped: 0,
    failures: [] as Array<{ bookingId: string; reason: string }>,
    bookings: [] as Array<Record<string, unknown>>,
  }

  try {
    const bookings = await getAllBookings()
    const eligibleBookings = bookings.filter((booking) => (
      booking.status === 'approved' &&
      booking.paymentStatus === 'pending' &&
      // Also when the owner marked it complete too, but never released the payment.
      booking.contractorCompleted === true
    ))

    summary.scanned = eligibleBookings.length

    for (const booking of eligibleBookings) {
      const decision = decideAutoRelease(booking, now, startAt)
      // IDs, amounts and dates only, so the log holds nothing about the client.
      const entry: Record<string, unknown> = {
        bookingId: booking.id,
        amount: booking.paymentAmount,
        markedDone: booking.contractorCompletedAt || null,
        serviceEnd: booking.endDate,
        action: decision.action,
        ...(decision.action === 'hold' && { reason: decision.reason }),
      }
      summary.bookings.push(entry)

      try {
        if (preview) {
          const payment = await stripe.paymentIntents.retrieve(booking.paymentIntentId)
          entry.stripeStatus = payment.status
          entry.stripeAmount = payment.amount / 100
          continue
        }

        if (decision.action === 'remind') {
          const reminderResult = await sendBookingCompletionReminder({
            bookingId: booking.id,
            reminderNumber: decision.reminderNumber,
          })

          if (reminderResult.ok) {
            summary.remindersSent += 1
          } else {
            summary.failures.push({ bookingId: booking.id, reason: reminderResult.reason })
          }
          continue
        }

        if (decision.action !== 'release') {
          summary.skipped += 1
          continue
        }

        const payment = await stripe.paymentIntents.retrieve(booking.paymentIntentId)
        const problem = checkPayment(booking, payment)
        if (problem) {
          entry.action = 'hold'
          entry.reason = problem
          summary.skipped += 1
          continue
        }

        try {
          await captureBookingPayment(booking.paymentIntentId, booking.id)
        } catch (error) {
          // One try only. Retrying every day would hit the same card again and again.
          await updateDoc(doc(db, 'bookings', booking.id), {
            autoReleaseError: errorText(error),
            autoReleaseFailedAt: new Date().toISOString(),
          })
          throw error
        }
        await updateDoc(doc(db, 'bookings', booking.id), {
          autoReleased: true,
          updatedAt: new Date().toISOString(),
        })
        summary.autoReleased += 1
      } catch (error) {
        const reason = errorText(error)
        console.error(`[auto-release] ${booking.id}: ${reason}`)
        summary.failures.push({ bookingId: booking.id, reason })
      }
    }

    // Vercel > Logs shows this after a run.
    console.log(`[auto-release] mode=${summary.mode} scanned=${summary.scanned} released=${summary.autoReleased} reminded=${summary.remindersSent}`)
    for (const entry of summary.bookings) console.log(`[auto-release] ${JSON.stringify(entry)}`)

    return NextResponse.json({ success: true, summary })
  } catch (error) {
    console.error('Auto-release cron failed:', error)
    return NextResponse.json({ error: 'Auto-release cron failed', summary }, { status: 500 })
  }
}
