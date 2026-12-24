import { NextRequest, NextResponse } from 'next/server'
import { sendServicesUpdatedNotification } from '@/lib/email/notifications'
import { bookingForCaller } from '@/lib/auth/api-guard'
import { getClientProfile } from '@/lib/firebase/client'
import { getContractorProfile } from '@/lib/firebase/contractors'
import { getAllPlatformServices } from '@/lib/firebase/services'
import { ensureServerSession } from '@/lib/firebase/server-session'

export async function POST(req: NextRequest) {
  await ensureServerSession()
  try {
    const { bookingId, previousServices, previousBookingData, statusReverted, previousStatus } = await req.json()
    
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

    if (!contractor.email) {
      return NextResponse.json({ error: 'Contractor email not found' }, { status: 400 })
    }

    // Send the email notification
    await sendServicesUpdatedNotification(booking, client, contractor, services, previousServices, previousBookingData, statusReverted, previousStatus)
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to send services updated notification:', error)
    return NextResponse.json({ error: 'Failed to send notification' }, { status: 500 })
  }
} 