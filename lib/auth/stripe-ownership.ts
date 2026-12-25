import { clerkClient } from '@clerk/nextjs/server'
import { collection, getDocs, query, where } from 'firebase/firestore'
import type Stripe from 'stripe'
import { db } from '@/firebase'

// Ownership is read from Stripe and Clerk. The IDs saved on a database record
// only say which object to look at, not who it belongs to.

export async function ownsCustomer(stripe: Stripe, userId: string, customerId: string) {
  const customer = await stripe.customers.retrieve(customerId)
  return !customer.deleted && customer.metadata?.clerkUserId === userId
}

export async function ownsAccount(stripe: Stripe, userId: string, accountId: string) {
  const account = await stripe.accounts.retrieve(accountId)
  const owner = account.metadata?.clerkUserId
  if (owner) return owner === userId

  // Payout accounts made before the owner was recorded on them: match the
  // verified sign-in email, or else require that only this contractor claims it.
  const clerk = await clerkClient()
  const user = await clerk.users.getUser(userId)
  const emails = user.emailAddresses
    .filter(address => address.verification?.status === 'verified')
    .map(address => address.emailAddress.toLowerCase())
  if (account.email && emails.includes(account.email.toLowerCase())) return true

  const claims = await getDocs(query(collection(db, 'contractors'), where('stripeAccountId', '==', accountId)))
  return claims.size === 1 && claims.docs[0].id === userId
}
