import { NextRequest, NextResponse } from 'next/server'
import { forbidden, getCaller, unauthorized } from '@/lib/auth/api-guard'
import { allowReapplication } from '@/lib/firebase/contractors'

export async function POST(req: NextRequest) {
  const caller = await getCaller()
  if (!caller) return unauthorized()
  if (!caller.isAdmin) return forbidden()

  const { userId } = await req.json()
  if (!userId) {
    return NextResponse.json({ error: 'Missing userId' }, { status: 400 })
  }
  try {
    await allowReapplication(userId)
    return NextResponse.json({ success: true })
  } catch (_err) {
    return NextResponse.json({ error: 'Failed to unban user' }, { status: 500 })
  }
} 