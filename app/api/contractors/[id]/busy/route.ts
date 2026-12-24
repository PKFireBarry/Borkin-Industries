import { NextRequest, NextResponse } from 'next/server'
import { getCaller, unauthorized } from '@/lib/auth/api-guard'
import { getGigsForContractor } from '@/lib/firebase/bookings'
import { ensureServerSession } from '@/lib/firebase/server-session'

/** When a contractor is booked. Others get dates and times only. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureServerSession()
  const { id } = await params
  const caller = await getCaller()
  if (!caller) return unauthorized()
  const gigs = await getGigsForContractor(id)
  if (caller.isAdmin || caller.userId === id) return NextResponse.json(gigs)
  return NextResponse.json(
    gigs
      .filter((b) => ['pending', 'approved', 'completed'].includes(b.status))
      .map((b) => ({
        id: b.id,
        contractorId: id,
        startDate: b.startDate,
        endDate: b.endDate,
        time: b.time ?? null,
        status: b.status,
        services: [],
      })),
  )
}
