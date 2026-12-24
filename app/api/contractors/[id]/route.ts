import { NextRequest, NextResponse } from 'next/server'
import { forbidden, getCaller, unauthorized } from '@/lib/auth/api-guard'
import { db } from '@/firebase'
import { doc, getDoc } from 'firebase/firestore'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: 'Missing contractor ID' }, { status: 400 })
  const caller = await getCaller()
  if (!caller) return unauthorized()
  if (!caller.isAdmin && caller.userId !== id) return forbidden()
  try {
    const contractorRef = doc(db, 'contractors', id)
    const snap = await getDoc(contractorRef)
    if (!snap.exists()) return NextResponse.json({ error: 'Contractor not found' }, { status: 404 })
    return NextResponse.json({ ...snap.data(), id })
  } catch (_err) {
    return NextResponse.json({ error: 'Failed to fetch contractor' }, { status: 500 })
  }
}