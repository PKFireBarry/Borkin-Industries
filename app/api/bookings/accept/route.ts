import { NextRequest, NextResponse } from 'next/server'
import { doc, updateDoc } from 'firebase/firestore'
import { db } from '@/firebase'
import { bookingForCaller } from '@/lib/auth/api-guard'
import { acceptProblem } from '@/lib/booking/calendar'
import { confirmedBookings } from '@/lib/firebase/booking-conflicts'
import { addBookingToCalendar, getContractorProfile } from '@/lib/firebase/contractors'
import { ensureServerSession } from '@/lib/firebase/server-session'

/** A sitter accepting a request. Refused when it falls on another gig or on time they blocked. */
export async function POST(request: NextRequest) {
  try {
    await ensureServerSession()
    const { bookingId } = await request.json()
    const result = await bookingForCaller(bookingId, 'contractor')
    if ('response' in result) return result.response
    const { booking } = result

    if (booking.status !== 'pending') {
      return NextResponse.json({ error: `This gig is already ${booking.status}. Refresh the page to see it.` }, { status: 409 })
    }

    const [accepted, sitter] = await Promise.all([
      confirmedBookings(booking.contractorId),
      getContractorProfile(booking.contractorId),
    ])
    const problem = acceptProblem(booking, accepted, sitter?.availability)
    if (problem) return NextResponse.json({ error: problem }, { status: 409 })

    await updateDoc(doc(db, 'bookings', booking.id), { status: 'approved', updatedAt: new Date().toISOString() })
    try {
      await addBookingToCalendar(booking.contractorId, booking)
    } catch (error) {
      // The gig itself already keeps this time taken in every clash check.
      console.error('[bookings/accept] calendar not updated:', error)
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[bookings/accept] failed:', error)
    return NextResponse.json({ error: 'The gig could not be accepted. Please try again.' }, { status: 500 })
  }
}
