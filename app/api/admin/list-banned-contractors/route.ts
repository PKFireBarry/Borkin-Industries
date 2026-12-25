import { NextResponse } from 'next/server'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../../../../firebase'
import { forbidden, getCaller, unauthorized } from '@/lib/auth/api-guard'
import { ensureServerSession } from '@/lib/firebase/server-session'

export async function GET() {
  await ensureServerSession()
  const caller = await getCaller()
  if (!caller) return unauthorized()
  if (!caller.isAdmin) return forbidden()

  const bannedRef = collection(db, 'banned_contractors')
  const snap = await getDocs(bannedRef)
  const banned = snap.docs.map(doc => doc.data())
  return NextResponse.json({ banned })
} 