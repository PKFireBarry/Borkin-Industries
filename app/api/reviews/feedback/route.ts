import { NextRequest, NextResponse } from 'next/server'
import { getCaller, unauthorized } from '@/lib/auth/api-guard'
import { saveContractorFeedback } from '@/lib/firebase/contractors'
import { ensureServerSession } from '@/lib/firebase/server-session'

/** A contractor answers a review on their own profile. */
export async function POST(request: NextRequest) {
  await ensureServerSession()
  const caller = await getCaller()
  if (!caller) return unauthorized()
  const { bookingId, comment } = await request.json()
  if (typeof bookingId !== 'string' || typeof comment !== 'string' || !comment.trim()) {
    return NextResponse.json({ error: 'Booking ID and comment are required' }, { status: 400 })
  }
  try {
    await saveContractorFeedback(caller.userId, bookingId, comment.slice(0, 2000))
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 })
  }
}
