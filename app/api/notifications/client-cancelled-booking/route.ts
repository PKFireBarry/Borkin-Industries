import { NextRequest, NextResponse } from 'next/server'
import { bookingForCaller } from '@/lib/auth/api-guard'
import { sendClientCancelledBookingNotification } from '@/lib/email/notifications'
import { getClientProfile } from '@/lib/firebase/client'
import { getContractorProfile } from '@/lib/firebase/contractors'
import { getAllPlatformServices } from '@/lib/firebase/services'
import type { Booking } from '@/types/booking'
import { ensureServerSession } from '@/lib/firebase/server-session'

export async function POST(request: NextRequest) {
  await ensureServerSession()
  try {
    const { booking: requested }: { booking?: Booking } = await request.json()

    const access = await bookingForCaller(requested?.id, 'client')
    if ('response' in access) return access.response
    const booking = access.booking

    // Fetch required data
    const [client, contractor, services] = await Promise.all([
      getClientProfile(booking.clientId),
      getContractorProfile(booking.contractorId),
      getAllPlatformServices()
    ])

    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }

    if (!contractor) {
      return NextResponse.json({ error: 'Contractor not found' }, { status: 404 })
    }

    if (!contractor.email) {
      return NextResponse.json({ error: 'Contractor email not found' }, { status: 400 })
    }

    // Send notification to contractor
    await sendClientCancelledBookingNotification(booking, client, contractor, services)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error sending client cancelled booking notification:', error)
    return NextResponse.json(
      { error: 'Failed to send notification' },
      { status: 500 }
    )
  }
} 