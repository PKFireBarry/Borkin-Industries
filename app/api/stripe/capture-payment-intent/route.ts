import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { bookingForCaller, forbidden } from '@/lib/auth/api-guard'
import { ownsCustomer } from '@/lib/auth/stripe-ownership'
import { BookingPaymentCaptureError, captureBookingPayment } from '@/lib/stripe/capture-booking-payment'
import { ensureServerSession } from '@/lib/firebase/server-session'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' })

export async function POST(req: NextRequest) {
  await ensureServerSession()
  const { paymentIntentId, bookingId } = await req.json()

  try {
    // Only the client who is paying (or an admin) can release the money.
    const access = await bookingForCaller(bookingId, 'client')
    if ('response' in access) return access.response
    if (access.booking.paymentIntentId !== paymentIntentId) return forbidden()
    if (!access.caller.isAdmin) {
      const intent = await stripe.paymentIntents.retrieve(paymentIntentId)
      if (typeof intent.customer !== 'string' || !(await ownsCustomer(stripe, access.caller.userId, intent.customer))) {
        return forbidden()
      }
    }

    const result = await captureBookingPayment(paymentIntentId, bookingId)
    return NextResponse.json(result)
  } catch (error) {
    console.error('Failed to capture PaymentIntent:', error)

    if (error instanceof BookingPaymentCaptureError) {
      return NextResponse.json(
        {
          error: error.message,
          needsReauth: error.needsReauth,
          clientSecret: error.clientSecret,
        },
        { status: error.statusCode }
      )
    }

    const errorMessage = error instanceof Error ? error.message : 'Stripe error'
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
