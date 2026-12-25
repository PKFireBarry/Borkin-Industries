import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { deleteDoc, doc } from 'firebase/firestore'
import { db } from '@/firebase'
import { bookingForCaller } from '@/lib/auth/api-guard'
import { sendOwnerCancelledNotifications } from '@/lib/email/notifications'
import { getClientProfile } from '@/lib/firebase/client'
import { getContractorProfile, removeBookingFromCalendar } from '@/lib/firebase/contractors'
import { getAllPlatformServices } from '@/lib/firebase/services'
import { ensureServerSession } from '@/lib/firebase/server-session'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' })

/**
 * An owner cancelling their booking. Releases the card hold, frees the sitter's
 * calendar (which the owner's browser is not allowed to edit), removes the record and
 * then emails both sides.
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
      await removeBookingFromCalendar(booking.contractorId, booking)
    }

    await deleteDoc(doc(db, 'bookings', booking.id))

    // One the sitter had already called off was emailed then.
    if (booking.status === 'pending' || booking.status === 'approved') {
      try {
        const [client, contractor, services] = await Promise.all([
          getClientProfile(booking.clientId),
          getContractorProfile(booking.contractorId),
          getAllPlatformServices(),
        ])
        if (client && contractor) await sendOwnerCancelledNotifications(booking, client, contractor, services)
      } catch (error) {
        console.error('[bookings/cancel] cancelled, but the emails were not sent:', error)
      }
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[bookings/cancel] failed:', error)
    return NextResponse.json({ error: 'The booking could not be cancelled' }, { status: 500 })
  }
}
