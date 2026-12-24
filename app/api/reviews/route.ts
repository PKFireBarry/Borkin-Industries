import { arrayUnion, doc, getDoc, updateDoc } from 'firebase/firestore'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/firebase'
import { bookingForCaller, forbidden } from '@/lib/auth/api-guard'
import { ensureServerSession } from '@/lib/firebase/server-session'

/** A client rates a finished, paid booking of their own, once. */
export async function POST(request: NextRequest) {
  await ensureServerSession()
  const { bookingId, rating, comment } = await request.json()
  const result = await bookingForCaller(bookingId, 'client')
  if ('response' in result) return result.response
  const { booking, caller } = result
  if (booking.clientId !== caller.userId) return forbidden()

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'Rating must be 1 to 5' }, { status: 400 })
  }
  if (booking.status !== 'completed' || booking.paymentStatus !== 'paid') {
    return NextResponse.json({ error: 'This booking is not finished yet' }, { status: 409 })
  }
  if (booking.review) {
    return NextResponse.json({ error: 'This booking already has a review' }, { status: 409 })
  }

  const review = {
    rating,
    ...(typeof comment === 'string' && { comment: comment.slice(0, 2000) }),
  }
  const now = new Date().toISOString()
  await updateDoc(doc(db, 'bookings', bookingId), { review: { ...review, createdAt: now } })

  const contractorRef = doc(db, 'contractors', booking.contractorId)
  if ((await getDoc(contractorRef)).exists()) {
    await updateDoc(contractorRef, { ratings: arrayUnion({ ...review, bookingId, date: now }) })
  }
  return NextResponse.json({ ok: true })
}
