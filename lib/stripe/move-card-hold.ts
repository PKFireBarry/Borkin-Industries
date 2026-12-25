import Stripe from 'stripe'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '@/firebase'
import { calculatePlatformFee, calculateStripeFee } from '@/lib/utils'
import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' })
const EDITABLE = ['requires_payment_method', 'requires_confirmation', 'requires_action']

/** A problem the admin can read and act on. The price is unchanged unless it says otherwise. */
export class PriceChangeError extends Error {
  constructor(message: string, readonly status = 502) {
    super(message)
  }
}

export interface MovedHold {
  /** Saved on the booking together with the new price. */
  bookingFields: Pick<Partial<Booking>, 'paymentIntentId' | 'paymentClientSecret'>
  /** Puts Stripe back as it was, when the booking could not be saved. */
  undo: () => Promise<void>
  /** Runs once the booking is saved. */
  finish: () => Promise<void>
}

const nothing = async () => {}

async function askStripe<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call()
  } catch (error) {
    console.error('Stripe refused a price change:', error)
    const detail = error instanceof Error && error.message ? ` Stripe said: ${error.message}` : ''
    throw new PriceChangeError(`Stripe did not accept the new price, so nothing changed.${detail}`)
  }
}

/** Changes what the owner's card will be charged and what the sitter is sent. Amounts in cents. */
export async function moveCardHold(booking: Booking, total: number, base: number): Promise<MovedHold> {
  if (!booking.paymentIntentId) return { bookingFields: {}, undo: nothing, finish: nothing }

  const old = await askStripe(() => stripe.paymentIntents.retrieve(booking.paymentIntentId))
  const amounts = {
    platformFee: String(calculatePlatformFee(base)),
    estimatedStripeFee: String(calculateStripeFee(base)),
    transferAmount: String(base),
  }

  if (EDITABLE.includes(old.status)) {
    // Bookings from before payouts were set up have nowhere to send a share.
    const share = (amount?: number | null) => (old.transfer_data && amount ? { transfer_data: { amount } } : {})
    await askStripe(() => stripe.paymentIntents.update(old.id, {
      amount: total,
      ...share(base),
      metadata: { ...old.metadata, ...amounts },
    }))
    return {
      bookingFields: {},
      finish: nothing,
      undo: async () => {
        try {
          await stripe.paymentIntents.update(old.id, {
            amount: old.amount,
            ...share(old.transfer_data?.amount ?? old.amount),
            metadata: old.metadata,
          })
        } catch (error) {
          console.error(`Card hold ${old.id} could not be put back:`, error)
          throw new PriceChangeError(
            `The new price was not saved, but Stripe already has it. Set it back to $${(old.amount / 100).toFixed(2)} in Stripe, or try saving again.`
          )
        }
      },
    }
  }

  if (old.status === 'succeeded') {
    throw new PriceChangeError('This booking has already been charged, so its price can\'t change.', 409)
  }
  if (old.status !== 'requires_capture') {
    throw new PriceChangeError(`This booking's payment is ${old.status.replace(/_/g, ' ')} in Stripe, so its price can't change.`, 409)
  }

  // Money already held can't be raised, so make a new hold before letting the old one go.
  const [contractorSnap, clientSnap] = await Promise.all([
    getDoc(doc(db, 'contractors', booking.contractorId)),
    getDoc(doc(db, 'clients', booking.clientId)),
  ])
  const destination = (contractorSnap.data() as Contractor | undefined)?.stripeAccountId
  const customer = (clientSnap.data() as Client | undefined)?.stripeCustomerId
    || (typeof old.customer === 'string' ? old.customer : undefined)
  if (!destination) {
    throw new PriceChangeError('This sitter has no payout account yet, so the price was not changed.', 409)
  }

  const replacement = await askStripe(() => stripe.paymentIntents.create({
    amount: total,
    currency: 'usd',
    customer,
    capture_method: 'manual',
    transfer_data: { destination, amount: base },
    automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
    metadata: { ...old.metadata, app: 'boorkin', contractorId: booking.contractorId, ...amounts },
  }))

  const letGo = async (id: string) => {
    try {
      await stripe.paymentIntents.cancel(id)
    } catch (error) {
      // An unused hold lapses by itself and is never charged by the app.
      console.error(`Unused card hold ${id} could not be cancelled:`, error)
    }
  }
  return {
    bookingFields: { paymentIntentId: replacement.id, paymentClientSecret: replacement.client_secret || '' },
    undo: () => letGo(replacement.id),
    finish: () => letGo(old.id),
  }
}
