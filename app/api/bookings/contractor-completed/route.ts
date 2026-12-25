import { NextRequest, NextResponse } from 'next/server'
import { bookingForCaller } from '@/lib/auth/api-guard'
import { setContractorCompleted } from '@/lib/firebase/bookings'
import { ensureServerSession } from '@/lib/firebase/server-session'
import { visitHasStarted } from '@/lib/booking/visit-start'

/**
 * A contractor marks a job done. The time is set here because the automatic
 * payment release counts 48 hours from it.
 */
export async function POST(request: NextRequest) {
  await ensureServerSession()
  const { bookingId, completed } = await request.json()
  const result = await bookingForCaller(bookingId, 'contractor')
  if ('response' in result) return result.response
  if (result.booking.status !== 'approved') {
    return NextResponse.json({ error: 'Only an approved booking can be marked done' }, { status: 409 })
  }
  if (completed !== false && !visitHasStarted(result.booking)) {
    return NextResponse.json({ error: "This visit hasn't started yet, so it can't be marked done" }, { status: 409 })
  }
  await setContractorCompleted(bookingId, completed !== false)
  return NextResponse.json({ ok: true })
}
