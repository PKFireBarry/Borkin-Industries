import { NextRequest, NextResponse } from 'next/server'
import { bookingForCaller } from '@/lib/auth/api-guard'
import {
  removeGigDatesFromContractorCalendar,
  removeGigTimeFromContractorCalendar,
} from '@/lib/firebase/contractors'
import { ensureServerSession } from '@/lib/firebase/server-session'

/** Frees the old dates when a client moves a booking that was already approved. */
export async function POST(request: NextRequest) {
  await ensureServerSession()
  const { bookingId } = await request.json()
  const result = await bookingForCaller(bookingId, 'client')
  if ('response' in result) return result.response
  const { booking } = result

  const hoursAway = (new Date(booking.startDate).getTime() - Date.now()) / 3_600_000
  if (booking.status !== 'approved' || hoursAway < 48) {
    return NextResponse.json({ error: 'This booking can no longer be moved' }, { status: 409 })
  }
  if (booking.time?.startTime && booking.time?.endTime) {
    await removeGigTimeFromContractorCalendar(booking.contractorId, booking.startDate, booking.endDate, booking.time)
  } else {
    await removeGigDatesFromContractorCalendar(booking.contractorId, booking.startDate, booking.endDate)
  }
  return NextResponse.json({ ok: true })
}
