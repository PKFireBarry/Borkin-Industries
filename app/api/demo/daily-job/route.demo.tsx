// Runs the real daily payment job on the demo's made-up data. This file is only
// part of a demo build (see pageExtensions in next.config.ts).
import { NextRequest } from 'next/server'
import { GET as dailyJob } from '@/app/api/cron/payment-auto-release/route'
import { sendDueVisitReminders } from '@/lib/notifications/visit-reminders'

export async function POST(request: NextRequest) {
  const before = { from: process.env.AUTO_RELEASE_FROM, secret: process.env.CRON_SECRET }
  // Switched on for this one run only. The real site's setting is untouched.
  process.env.AUTO_RELEASE_FROM = '2000-01-01'
  process.env.CRON_SECRET = 'demo-run'
  try {
    await sendDueVisitReminders()
    return await dailyJob(new NextRequest(new URL('/api/cron/payment-auto-release', request.url), { headers: { authorization: 'Bearer demo-run' } }))
  } finally {
    for (const [name, value] of [['AUTO_RELEASE_FROM', before.from], ['CRON_SECRET', before.secret]] as const) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
  }
}
