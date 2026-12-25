import { NextRequest, NextResponse } from 'next/server'
import { sendContactEmail } from '@/lib/email/notifications'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, email, subject, message, website } = body

    // Hidden field that people never see. Scripts that fill every field get a
    // normal-looking success and nothing is sent.
    if (website) {
      return NextResponse.json({ success: true, message: 'Email sent successfully' })
    }

    // Validate required fields
    const fields = [name, email, subject, message]
    if (fields.some(value => typeof value !== 'string' || !value.trim())) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      )
    }

    if (name.length > 100 || email.length > 200 || subject.length > 150 || message.length > 5000) {
      return NextResponse.json(
        { error: 'One of the fields is too long' },
        { status: 400 }
      )
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      )
    }

    // Send email
    const result = await sendContactEmail({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
    })

    return NextResponse.json({
      success: true,
      message: 'Email sent successfully',
      messageIds: {
        company: result.companyMessageId,
        customer: result.customerMessageId,
      },
    })
  } catch (error) {
    console.error('Contact form error:', error)
    return NextResponse.json(
      { error: 'Failed to send email. Please try again later.' },
      { status: 500 }
    )
  }
} 