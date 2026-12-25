import { NextRequest, NextResponse } from 'next/server'
import { bookingForCaller } from '@/lib/auth/api-guard'
import { setClientCompleted } from '@/lib/firebase/bookings'
import { ensureServerSession } from '@/lib/firebase/server-session'
import { visitHasStarted } from '@/lib/booking/visit-start'

/** A pet owner says the visit is done, before their sitter has. Nothing is charged here. */
export async function POST(request: NextRequest) {
  await ensureServerSession()
  const { bookingId, completed } = await request.json()
  const result = await bookingForCaller(bookingId, 'client')
  if ('response' in result) return result.response
  if (result.booking.status !== 'approved') {
    return NextResponse.json({ error: 'Only an approved booking can be marked complete' }, { status: 409 })
  }
  if (completed !== false && !visitHasStarted(result.booking)) {
    return NextResponse.json({ error: "This visit hasn't started yet, so it can't be marked complete" }, { status: 409 })
  }
  await setClientCompleted(bookingId, completed !== false)
  return NextResponse.json({ ok: true })
}
