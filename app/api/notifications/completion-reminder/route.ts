import { NextRequest, NextResponse } from 'next/server'
import { bookingForCaller } from '@/lib/auth/api-guard'
import { sendBookingCompletionReminder } from '@/lib/notifications/completion-reminders'
import { ensureServerSession } from '@/lib/firebase/server-session'

export async function POST(request: NextRequest) {
  await ensureServerSession()
  try {
    const { bookingId, reminderNumber = 1 } = await request.json()

    const access = await bookingForCaller(bookingId, 'contractor')
    if ('response' in access) return access.response

    const result = await sendBookingCompletionReminder({ bookingId, reminderNumber })

    if (!result.ok) {
      const status = result.reason === 'booking-not-found' ? 404 : 400
      return NextResponse.json({ error: result.reason }, { status })
    }

    return NextResponse.json({ success: true, reminderNumber: result.reminderNumber })
  } catch (error) {
    console.error('Failed to send completion reminder:', error)
    return NextResponse.json({ error: 'Failed to send completion reminder' }, { status: 500 })
  }
}
