import type Stripe from 'stripe'
import { getClientProfile } from '@/lib/firebase/client'
import { getContractorProfile } from '@/lib/firebase/contractors'
import { validateProfileCompleteness } from '@/lib/validation/profile-completeness'

/**
 * Server only. Why this booking cannot be made yet, or null when both sides
 * have finished setting up. The buttons check the same things, but only this
 * check cannot be skipped by the browser.
 */
export async function bookingBlocker(stripe: Stripe, clientId: string, customerId: string, contractorId: string) {
  const cards = await stripe.paymentMethods.list({ customer: customerId, type: 'card', limit: 1 })
  const setup = validateProfileCompleteness(await getClientProfile(clientId), cards.data.length > 0)
  if (!setup.isComplete) return `Finish setting up your account first. Missing: ${setup.missingFields.join(', ')}.`

  const sitter = await getContractorProfile(contractorId)
  if (sitter?.application?.status !== 'approved') return 'This sitter is not approved to take bookings yet.'
  return null
}
