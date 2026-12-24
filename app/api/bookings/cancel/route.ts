import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { deleteDoc, doc } from 'firebase/firestore'
import { db } from '@/firebase'
import { bookingForCaller } from '@/lib/auth/api-guard'
import {
  removeGigDatesFromContractorCalendar,
  removeGigTimeFromContractorCalendar,
} from '@/lib/firebase/contractors'
import { ensureServerSession } from '@/lib/firebase/server-session'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' })

/**
 * An owner cancelling their booking. Releases the card hold, frees the sitter's
 * calendar (which the owner's browser is not allowed to edit) and removes the record.
 */
export async function POST(request: NextRequest) {
  try {
    await ensureServerSession()
    const { bookingId } = await request.json()
    const result = await bookingForCaller(bookingId, 'client')
    if ('response' in result) return result.response
    const { booking } = result

    if (booking.status === 'completed' || booking.paymentStatus === 'paid') {
      return NextResponse.json({ error: 'A completed or paid booking cannot be cancelled' }, { status: 409 })
    }

    if (booking.paymentIntentId) {
      const intent = await stripe.paymentIntents.retrieve(booking.paymentIntentId)
      if (intent.status !== 'canceled') await stripe.paymentIntents.cancel(booking.paymentIntentId)
    }

    if (booking.status === 'approved') {
      if (booking.time?.startTime && booking.time?.endTime) {
        await removeGigTimeFromContractorCalendar(booking.contractorId, booking.startDate, booking.endDate, booking.time)
      } else {
        await removeGigDatesFromContractorCalendar(booking.contractorId, booking.startDate, booking.endDate)
      }
    }

    await deleteDoc(doc(db, 'bookings', booking.id))
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[bookings/cancel] failed:', error)
    return NextResponse.json({ error: 'The booking could not be cancelled' }, { status: 500 })
  }
}
