import { NextRequest, NextResponse } from 'next/server'
import { ensureServerSession } from '@/lib/firebase/server-session'
import { sendDueVisitReminders } from '@/lib/notifications/visit-reminders'

/** Once a day. Sends nothing until VISIT_REMINDERS is "on" and CRON_SECRET is set. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (process.env.VISIT_REMINDERS !== 'on') return NextResponse.json({ mode: 'off' })

  await ensureServerSession()
  try {
    const summary = await sendDueVisitReminders()
    console.log(`[visit-reminders] due=${summary.due} sent=${summary.sent} failed=${summary.failed.length}`)
    return NextResponse.json({ mode: 'on', ...summary })
  } catch (error) {
    console.error('[visit-reminders] failed:', error)
    return NextResponse.json({ error: 'Visit reminders failed' }, { status: 500 })
  }
}
