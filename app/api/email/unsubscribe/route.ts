import { NextRequest, NextResponse } from 'next/server'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { db } from '@/firebase'
import { isUnsubscribeLink } from '@/lib/auth/unsubscribe'
import { ensureServerSession } from '@/lib/firebase/server-session'

/** Turns news and offers off. Used by the page behind the link and by the inbox's own unsubscribe button. */
export async function POST(request: NextRequest) {
  const clientId = request.nextUrl.searchParams.get('u')
  if (!isUnsubscribeLink(clientId, request.nextUrl.searchParams.get('t'))) {
    return NextResponse.json({ error: 'This link is not valid' }, { status: 400 })
  }
  try {
    await ensureServerSession()
    const ref = doc(db, 'clients', clientId!)
    // Someone who has since left has nothing to turn off.
    if ((await getDoc(ref)).exists()) await updateDoc(ref, { newsEmails: false })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[unsubscribe] failed:', error)
    return NextResponse.json({ error: 'That did not work. Please try again.' }, { status: 500 })
  }
}
