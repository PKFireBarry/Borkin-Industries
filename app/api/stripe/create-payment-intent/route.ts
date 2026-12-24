import { NextRequest, NextResponse } from 'next/server'
import { forbidden, getCaller, unauthorized } from '@/lib/auth/api-guard'
import { ownsAccount, ownsCustomer } from '@/lib/auth/stripe-ownership'
import Stripe from 'stripe'
import { db } from '@/firebase'
import { doc, getDoc } from 'firebase/firestore'
import type { Contractor } from '@/types/contractor'
import { quoteBooking, QuoteError } from '@/lib/booking/quote.server'
import { ensureServerSession } from '@/lib/firebase/server-session'
import { bookingBlocker } from '@/lib/booking/readiness'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' })

export async function POST(req: NextRequest) {
  await ensureServerSession()
  const caller = await getCaller()
  if (!caller) return unauthorized()

  const body = await req.json()
  // The browser says what was chosen. What it costs is worked out here.
  const { currency, customerId, paymentMethodId, contractorId, services, startDate, endDate, couponCode, idempotencyKey } = body
  if (!currency || !customerId || !contractorId || !Array.isArray(services) || !startDate || !endDate) {
    console.error('[stripe] Missing required fields:', { currency, customerId, contractorId })
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }
  if (!caller.isAdmin && !(await ownsCustomer(stripe, caller.userId, customerId))) return forbidden()
  if (!caller.isAdmin) {
    const blocker = await bookingBlocker(stripe, caller.userId, customerId, contractorId)
    if (blocker) return NextResponse.json({ error: blocker }, { status: 409 })
  }

  // Fetch contractor's Stripe account ID
  const contractorRef = doc(db, 'contractors', contractorId)
  const contractorSnap = await getDoc(contractorRef)
  if (!contractorSnap.exists()) {
    return NextResponse.json({ error: 'Contractor not found' }, { status: 404 })
  }
  const contractor = contractorSnap.data() as Contractor
  if (!contractor.stripeAccountId) {
    return NextResponse.json({ error: 'Contractor has no Stripe account' }, { status: 400 })
  }
  try {
    // Stops a changed database record from sending the payout somewhere else.
    if (!(await ownsAccount(stripe, contractorId, contractor.stripeAccountId))) {
      console.error('[stripe] Payout account does not match contractor:', contractorId)
      return NextResponse.json({ error: "The contractor's payout account could not be verified" }, { status: 400 })
    }

    let quote
    try {
      quote = await quoteBooking({
        contractorId,
        serviceIds: services.map((s: { serviceId?: string }) => s?.serviceId || ''),
        startDate,
        endDate,
        couponCode,
      })
    } catch (error) {
      if (error instanceof QuoteError) return NextResponse.json({ error: error.message }, { status: 400 })
      throw error
    }
    const amount = quote.total
    const transferAmount = quote.base
    const platformFeeAmount = quote.platformFee
    const estimatedStripeFee = quote.stripeFee

    const transferData = { 
      destination: contractor.stripeAccountId,
      amount: transferAmount
    }
    
    // Create PaymentIntent without confirming - only authorize when booking is completed
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
      customer: customerId,
      payment_method: paymentMethodId || undefined,
      capture_method: 'manual',
      transfer_data: transferData,
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: 'never' // Prevent redirect-based payment methods
      },
      // The browser's extra details go first so they can't replace ours.
      metadata: { 
        ...body.metadata,
        app: 'boorkin', 
        contractorId,
        platformFee: platformFeeAmount.toString(),
        estimatedStripeFee: estimatedStripeFee.toString(),
        transferAmount: transferAmount.toString()
      },
    }, idempotencyKey ? { idempotencyKey: `${idempotencyKey}_${amount}` } : undefined)
    return NextResponse.json({ id: paymentIntent.id, clientSecret: paymentIntent.client_secret, quote })
  } catch (err) {
    console.error('Failed to create PaymentIntent:', err)
    return NextResponse.json({ error: 'Stripe error' }, { status: 500 })
  }
} 