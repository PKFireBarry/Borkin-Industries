import { NextResponse } from 'next/server'
import { getCaller, unauthorized } from '@/lib/auth/api-guard'
import { publicContractor } from '@/lib/auth/public-views'
import { getAllContractors } from '@/lib/firebase/contractors'
import { ensureServerSession } from '@/lib/firebase/server-session'

/** The list clients browse: approved contractors, public fields only. */
export async function GET() {
  await ensureServerSession()
  const caller = await getCaller()
  if (!caller) return unauthorized()
  const contractors = await getAllContractors()
  if (caller.isAdmin) return NextResponse.json(contractors)
  return NextResponse.json(
    contractors.filter((c) => c.application?.status === 'approved').map((c) => publicContractor(c)),
  )
}
