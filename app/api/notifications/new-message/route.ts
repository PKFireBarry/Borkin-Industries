import { NextRequest, NextResponse } from 'next/server'
import { bookingForCaller, forbidden } from '@/lib/auth/api-guard'
import { sendNewMessageNotification } from '@/lib/email/notifications'
import { getClientProfile } from '@/lib/firebase/client'
import { getContractorProfile } from '@/lib/firebase/contractors'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { Message } from '@/types/messaging'
import { ensureServerSession } from '@/lib/firebase/server-session'

interface MessageNotificationRequest {
  recipientId: string
  senderId: string
  message: {
    id: string
    content: string
    timestamp: string // ISO string
    chatId: string
  }
  isRecipientClient: boolean
  isSenderClient: boolean
}

export async function POST(request: NextRequest) {
  await ensureServerSession()
  try {
    const { message }: MessageNotificationRequest = await request.json()

    if (!message) {
      return NextResponse.json({ error: 'Missing required data' }, { status: 400 })
    }

    // A chat's ID is its booking's ID. Sender and recipient come from the
    // session and the booking, not from the browser.
    const access = await bookingForCaller(message.chatId, 'either')
    if ('response' in access) return access.response
    const { booking, caller } = access
    const isSenderClient = booking.clientId === caller.userId
    if (!isSenderClient && booking.contractorId !== caller.userId) return forbidden()
    const senderId = caller.userId
    const recipientId = isSenderClient ? booking.contractorId : booking.clientId
    const isRecipientClient = !isSenderClient

    // Fetch recipient and sender profiles
    const [recipient, sender] = await Promise.all([
      isRecipientClient ? getClientProfile(recipientId) : getContractorProfile(recipientId),
      isSenderClient ? getClientProfile(senderId) : getContractorProfile(senderId)
    ])

    if (!recipient) {
      return NextResponse.json({ error: 'Recipient not found' }, { status: 404 })
    }

    if (!sender) {
      return NextResponse.json({ error: 'Sender not found' }, { status: 404 })
    }

    if (!recipient.email) {
      return NextResponse.json({ error: 'Recipient email not found' }, { status: 400 })
    }

    // Build message object for email template
    const messageForEmail: Message = {
      id: message.id,
      chatId: message.chatId,
      senderId,
      receiverId: recipientId,
      text: message.content,
      timestamp: new Date(message.timestamp).getTime(),
      readBy: { [senderId]: true },
    }

    // Send notification (function expects message, recipientName, senderName, recipientEmail, isContractor)
    await sendNewMessageNotification(
      messageForEmail,
      (recipient as Client | Contractor).name,
      (sender as Client | Contractor).name,
      (recipient as Client | Contractor).email,
      !isRecipientClient
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error sending new message notification:', error)
    return NextResponse.json(
      { error: 'Failed to send notification' },
      { status: 500 }
    )
  }
} 