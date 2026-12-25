import { NextRequest, NextResponse } from 'next/server'
import { bookingForCaller } from '@/lib/auth/api-guard'
import { updateBooking } from '@/lib/booking/update-booking.server'
import { QuoteError } from '@/lib/booking/quote.server'
import { ensureServerSession } from '@/lib/firebase/server-session'

export async function POST(req: NextRequest) {
  await ensureServerSession()
  const { bookingId, newServices, newStartDate, newEndDate, newEndTime, couponCode, preview } = await req.json()
  const found = await bookingForCaller(bookingId, 'client')
  if ('response' in found) return found.response
  if (!Array.isArray(newServices)) return NextResponse.json({ error: 'Choose at least one service.' }, { status: 400 })

  try {
    const booking = await updateBooking({ booking: found.booking, newServices, newStartDate, newEndDate, newEndTime, couponCode, preview: preview === true })
    return NextResponse.json(booking)
  } catch (error) {
    if (error instanceof QuoteError) return NextResponse.json({ error: error.message }, { status: 400 })
    console.error('Error updating booking:', error)
    return NextResponse.json({ error: 'Could not save the changes. Please try again.' }, { status: 500 })
  }
}
