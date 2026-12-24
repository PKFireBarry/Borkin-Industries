import { currentUser } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth/role-helpers'
import { getBookingById } from '@/lib/firebase/bookings'
import { ensureServerSession } from '@/lib/firebase/server-session'
import type { Booking } from '@/types/booking'

export type Caller = { userId: string; isAdmin: boolean }

/** The signed-in user, taken from the session and never from the request body. */
export async function getCaller(): Promise<Caller | null> {
  const user = await currentUser()
  if (!user) return null
  await ensureServerSession()
  return { userId: user.id, isAdmin: isAdmin(user) }
}

export const unauthorized = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
export const forbidden = () => NextResponse.json({ error: 'Not allowed' }, { status: 403 })

/**
 * Loads a booking from the database and checks the caller's side of it.
 * Admins pass either side. Use the returned booking, not one sent by the browser.
 */
export async function bookingForCaller(
  bookingId: unknown,
  side: 'client' | 'contractor' | 'either'
): Promise<{ booking: Booking; caller: Caller } | { response: NextResponse }> {
  const caller = await getCaller()
  if (!caller) return { response: unauthorized() }
  if (typeof bookingId !== 'string' || !bookingId) {
    return { response: NextResponse.json({ error: 'Booking ID is required' }, { status: 400 }) }
  }

  const booking = await getBookingById(bookingId)
  if (!booking) return { response: NextResponse.json({ error: 'Booking not found' }, { status: 404 }) }

  const isClient = booking.clientId === caller.userId
  const isContractor = booking.contractorId === caller.userId
  const allowed =
    caller.isAdmin ||
    (side === 'client' ? isClient : side === 'contractor' ? isContractor : isClient || isContractor)

  return allowed ? { booking, caller } : { response: forbidden() }
}
