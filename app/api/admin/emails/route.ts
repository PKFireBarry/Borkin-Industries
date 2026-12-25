import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@clerk/nextjs/server'
import { isAdmin } from '@/lib/auth/role-helpers'
import { BATCH, listCampaigns, listRecipients, mailingAddress, readAnnouncement, sendBatch, sendOne } from '@/lib/email/broadcast'
import { ensureServerSession } from '@/lib/firebase/server-session'

export const maxDuration = 60

async function admin() {
  const user = await currentUser()
  if (!user || !isAdmin(user)) return null
  await ensureServerSession()
  return { name: user.firstName || 'there', email: user.emailAddresses[0]?.emailAddress || '' }
}
const refuse = () => NextResponse.json({ error: 'Not allowed' }, { status: 403 })
const problem = (error: string, status = 400) => NextResponse.json({ error }, { status })

export async function GET() {
  const me = await admin()
  if (!me) return refuse()
  try {
    const [recipients, campaigns] = await Promise.all([listRecipients(), listCampaigns()])
    return NextResponse.json({
      recipients,
      campaigns: campaigns.map(({ id, kind, heading, createdAt, sent }) => ({ id, kind, heading, createdAt, count: sent.length })),
      address: mailingAddress(),
      me: me.email,
      batch: BATCH,
    })
  } catch (error) {
    console.error('[admin/emails] load failed:', error)
    return problem('The list of people could not be loaded. Please try again.', 500)
  }
}

/** action "test" sends one copy to the admin. action "send" sends one batch. */
export async function POST(request: NextRequest) {
  const me = await admin()
  if (!me) return refuse()
  const body = await request.json().catch(() => ({}))
  const announcement = readAnnouncement(body.email)
  if (typeof announcement === 'string') return problem(announcement)
  if (announcement.kind === 'offer' && !mailingAddress()) return problem('Offers need your mailing address first.')

  if (body.action === 'test') {
    if (!me.email) return problem('Your account has no email address.')
    try {
      await sendOne(announcement, me)
      return NextResponse.json({ ok: true, to: me.email })
    } catch (error) {
      console.error('[admin/emails] test failed:', error)
      return problem('The test email could not be sent. Please try again.', 502)
    }
  }

  const { campaignId, keys } = body
  if (body.action !== 'send' || typeof campaignId !== 'string' || !/^[\w-]{8,64}$/.test(campaignId)) return problem('Nothing was sent.')
  if (!Array.isArray(keys) || !keys.length || keys.length > BATCH || keys.some((k) => typeof k !== 'string')) return problem('Choose who gets it.')
  try {
    return NextResponse.json(await sendBatch(campaignId, announcement, keys, me.email))
  } catch (error) {
    console.error('[admin/emails] send failed:', error)
    return problem('Sending stopped. The people who already got it are saved, so you can carry on.', 500)
  }
}
