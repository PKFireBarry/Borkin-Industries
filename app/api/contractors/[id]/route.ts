import { NextRequest, NextResponse } from 'next/server'
import { getCaller, unauthorized } from '@/lib/auth/api-guard'
import { hasBookingBetween, publicContractor } from '@/lib/auth/public-views'
import { getContractorProfile } from '@/lib/firebase/contractors'
import { ensureServerSession } from '@/lib/firebase/server-session'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureServerSession()
  const { id } = await params;
  if (!id) return NextResponse.json({ error: 'Missing contractor ID' }, { status: 400 })
  const caller = await getCaller()
  if (!caller) return unauthorized()
  try {
    const contractor = await getContractorProfile(id)
    // No record yet is normal for a new contractor, so it is not an error.
    if (!contractor) return NextResponse.json(null)
    if (caller.isAdmin || caller.userId === id) return NextResponse.json(contractor)
    const booked = await hasBookingBetween(caller.userId, id)
    return NextResponse.json(publicContractor(contractor, { address: booked }))
  } catch (_err) {
    return NextResponse.json({ error: 'Failed to fetch contractor' }, { status: 500 })
  }
}
