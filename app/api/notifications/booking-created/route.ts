import { NextRequest, NextResponse } from 'next/server'
import { sendBookingCreatedNotifications } from '@/lib/email/notifications'
import { bookingForCaller } from '@/lib/auth/api-guard'
import { getClientProfile } from '@/lib/firebase/client'
import { getContractorProfile } from '@/lib/firebase/contractors'
import { getAllPlatformServices } from '@/lib/firebase/services'
import { ensureServerSession } from '@/lib/firebase/server-session'

export async function POST(req: NextRequest) {
  await ensureServerSession()
  try {
    const { bookingId } = await req.json()
    
    const access = await bookingForCaller(bookingId, 'client')
    if ('response' in access) return access.response
    const booking = access.booking

    // Fetch required data for email templates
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

    if (!client.email) {
      return NextResponse.json({ error: 'Client email not found' }, { status: 400 })
    }

    // Send the email notifications
    await sendBookingCreatedNotifications(booking, client, contractor, services)
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to send booking creation notification:', error)
    return NextResponse.json({ error: 'Failed to send notification' }, { status: 500 })
  }
} 