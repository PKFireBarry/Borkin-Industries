import { NextRequest, NextResponse } from 'next/server'
import { forbidden, getCaller, unauthorized } from '@/lib/auth/api-guard'
import { clientForContractor, hasBookingBetween } from '@/lib/auth/public-views'
import { getClientProfile, getPetsByIds } from '@/lib/firebase/client'
import { ensureServerSession } from '@/lib/firebase/server-session'

/** A client's record: for that client, an admin, or a contractor they booked. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureServerSession()
  const { id } = await params
  const caller = await getCaller()
  if (!caller) return unauthorized()
  const own = caller.isAdmin || caller.userId === id
  if (!own && !(await hasBookingBetween(id, caller.userId))) return forbidden()

  const petIds = request.nextUrl.searchParams.get('petIds')
  if (petIds) return NextResponse.json(await getPetsByIds(id, petIds.split(',').slice(0, 30)))

  const client = await getClientProfile(id)
  if (!client) return NextResponse.json(null)
  return NextResponse.json(own ? client : clientForContractor(client, id))
}
