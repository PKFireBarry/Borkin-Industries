import { NextRequest, NextResponse } from 'next/server'
import { forbidden, getCaller, unauthorized } from '@/lib/auth/api-guard'
import { ownsAccount, ownsCustomer } from '@/lib/auth/stripe-ownership'
import Stripe from 'stripe'
import { db } from '@/firebase'
import { doc, getDoc } from 'firebase/firestore'
import type { Contractor } from '@/types/contractor'
import { calculatePlatformFee, calculateStripeFee } from '@/lib/utils'
import { ensureServerSession } from '@/lib/firebase/server-session'
import { bookingBlocker } from '@/lib/booking/readiness'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' })

export async function POST(req: NextRequest) {
  await ensureServerSession()
  const caller = await getCaller()
  if (!caller) return unauthorized()

  const body = await req.json()
  const { amount, currency, customerId, paymentMethodId, contractorId, baseServiceAmount, idempotencyKey } = body
  if (!amount || !currency || !customerId || !contractorId) {
    console.error('[stripe] Missing required fields:', { amount, currency, customerId, contractorId })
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

    // New fee structure: client pays fees, contractor receives full service amount
    let transferAmount: number;
    let platformFeeAmount: number;
    let estimatedStripeFee: number;
    
    if (baseServiceAmount) {
      // New fee structure: contractor receives the full base service amount
      transferAmount = baseServiceAmount;
      platformFeeAmount = calculatePlatformFee(baseServiceAmount);
      estimatedStripeFee = calculateStripeFee(baseServiceAmount);
    } else {
      // Legacy fee structure: deduct fees from total amount
      platformFeeAmount = calculatePlatformFee(amount);
      estimatedStripeFee = calculateStripeFee(amount);
      transferAmount = amount - platformFeeAmount - estimatedStripeFee;
    }
    
    // Ensure transfer amount is positive
    if (transferAmount <= 0) {
      return NextResponse.json({ error: 'Transfer amount would be negative after fees' }, { status: 400 })
    }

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
    }, idempotencyKey ? { idempotencyKey } : undefined)
    return NextResponse.json({ id: paymentIntent.id, clientSecret: paymentIntent.client_secret })
  } catch (err) {
    console.error('Failed to create PaymentIntent:', err)
    return NextResponse.json({ error: 'Stripe error' }, { status: 500 })
  }
} 