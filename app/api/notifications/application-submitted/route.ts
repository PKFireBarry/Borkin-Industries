import { NextRequest, NextResponse } from 'next/server'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from '@/firebase'
import { forbidden, getCaller, unauthorized } from '@/lib/auth/api-guard'
import { sendApplicationReceivedNotifications } from '@/lib/email/notifications'
import { applicantFrom } from '@/lib/notifications/applicant'

/** An applicant just sent their application in. Emails them and the team, once. */
export async function POST(request: NextRequest) {
  const caller = await getCaller()
  if (!caller) return unauthorized()
  const { applicationId } = await request.json()
  if (typeof applicationId !== 'string' || !applicationId || applicationId.includes('/')) {
    return NextResponse.json({ error: 'Application ID is required' }, { status: 400 })
  }

  const ref = doc(db, 'contractorApplications', applicationId)
  const application = (await getDoc(ref)).data()
  if (!application || application.userId !== caller.userId) return forbidden()
  if (application.receivedEmailAt || application.status !== 'pending') return NextResponse.json({ ok: true })

  await updateDoc(ref, { receivedEmailAt: new Date().toISOString() })
  await sendApplicationReceivedNotifications(applicantFrom(application))
  return NextResponse.json({ ok: true })
}
