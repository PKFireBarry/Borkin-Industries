import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { forbidden, getCaller, unauthorized } from '@/lib/auth/api-guard'
import { ownsCustomer } from '@/lib/auth/stripe-ownership'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' })

export async function POST(req: NextRequest) {
  try {
    const caller = await getCaller()
    if (!caller) return unauthorized()

    const { paymentIntentId } = await req.json()
    if (!paymentIntentId) {
      return NextResponse.json({ error: 'Missing paymentIntentId' }, { status: 400 })
    }
    // The client paying, the contractor being paid, or an admin.
    if (!caller.isAdmin) {
      const existing = await stripe.paymentIntents.retrieve(paymentIntentId)
      const allowed =
        existing.metadata?.contractorId === caller.userId ||
        (typeof existing.customer === 'string' && (await ownsCustomer(stripe, caller.userId, existing.customer)))
      if (!allowed) return forbidden()
    }

    const intent = await stripe.paymentIntents.cancel(paymentIntentId)
    console.log('[cancel-payment-intent] Stripe response:', intent.status)
    return NextResponse.json({ success: true, status: intent.status, intent })
  } catch (err: unknown) {
    console.error('[cancel-payment-intent] Failed to cancel PaymentIntent:', err)
    const errorMessage = err instanceof Error ? err.message : 'Stripe error';
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
} 