import { NextRequest, NextResponse } from 'next/server'
import { forbidden, getCaller, unauthorized } from '@/lib/auth/api-guard'
import { ownsAccount } from '@/lib/auth/stripe-ownership'
import Stripe from 'stripe'
import { db } from '@/firebase'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { ensureServerSession } from '@/lib/firebase/server-session'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' })

export async function POST(req: NextRequest) {
  await ensureServerSession()
  const caller = await getCaller()
  if (!caller) return unauthorized()

  const { stripeAccountId, contractorId } = await req.json()
  if (!stripeAccountId || !contractorId) {
    return NextResponse.json({ error: 'Missing stripeAccountId or contractorId' }, { status: 400 })
  }
  try {
    if (!caller.isAdmin && (contractorId !== caller.userId || !(await ownsAccount(stripe, caller.userId, stripeAccountId)))) {
      return forbidden()
    }

    const transfers = await stripe.transfers.list({
      destination: stripeAccountId,
      limit: 20,
    })
    const payouts = transfers.data.map(t => ({
      id: t.id,
      amount: t.amount,
      currency: t.currency,
      created: t.created,
      description: t.description,
    }))

    // Fetch contractor gigs that matter to payment state visibility.
    const bookingsRef = collection(db, 'bookings')
    const q = query(
      bookingsRef,
      where('contractorId', '==', contractorId)
    )
    const snapshot = await getDocs(q)
    const gigs = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter((gig: any) => {
        const paymentStatus = gig.paymentStatus || 'pending'
        return ['paid', 'escrow', 'pending'].includes(paymentStatus)
      })

    return NextResponse.json({ payouts, gigs })
  } catch (err) {
    console.error('Failed to list payouts or gigs:', err)
    return NextResponse.json({ error: 'Stripe or Firestore error' }, { status: 500 })
  }
} 
