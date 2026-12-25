import { NextRequest, NextResponse } from 'next/server'
import { collection, doc, getDocs, query, serverTimestamp, updateDoc, where } from 'firebase/firestore'
import { db } from '@/firebase'
import { forbidden, getCaller, unauthorized } from '@/lib/auth/api-guard'
import { repairedCalendar } from '@/lib/booking/calendar'
import { getAllContractors } from '@/lib/firebase/contractors'
import type { Booking } from '@/types/booking'

/**
 * One-time repair for evening gigs that were blocked a day late on sitters' calendars.
 * GET only looks. POST saves, and only if the list is still the one the admin saw.
 */
async function findRepairs() {
  const [sitters, gigs] = await Promise.all([
    getAllContractors(),
    getDocs(query(collection(db, 'bookings'), where('status', 'in', ['approved', 'completed']))),
  ])
  const accepted = gigs.docs.map((d) => ({ id: d.id, ...d.data() }) as Booking)
  return sitters.flatMap((sitter) => {
    const fix = repairedCalendar(sitter.availability, accepted.filter((b) => b.contractorId === sitter.id))
    return fix ? [{ id: sitter.id, name: sitter.name || 'Unnamed sitter', ...fix }] : []
  })
}

const listed = (repairs: Awaited<ReturnType<typeof findRepairs>>) =>
  repairs.map(({ id, name, freed, blocked }) => ({ id, name, freed, blocked }))

async function guard() {
  const caller = await getCaller()
  return !caller ? unauthorized() : caller.isAdmin ? null : forbidden()
}

export async function GET() {
  try {
    return (await guard()) || NextResponse.json({ sitters: listed(await findRepairs()) })
  } catch (error) {
    console.error('[admin/calendar-days] check failed:', error)
    return NextResponse.json({ error: 'The calendars could not be checked. Nothing was changed.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const refused = await guard()
  if (refused) return refused
  const fixed: string[] = []
  try {
    const { seen } = await request.json()
    const repairs = await findRepairs()
    const sitters = listed(repairs)
    if (JSON.stringify(seen) !== JSON.stringify(sitters)) {
      return NextResponse.json(
        { error: 'A calendar changed since you looked. Nothing was saved. Here is the new list.', sitters },
        { status: 409 }
      )
    }
    for (const { id, next, freed, blocked } of repairs) {
      // Kept in the log, so a change can be put back by hand.
      console.log('[admin/calendar-days]', JSON.stringify({ sitter: id, freed, blocked }))
      await updateDoc(doc(db, 'contractors', id), {
        'availability.unavailableDates': next.unavailableDates,
        'availability.dailyAvailability': next.dailyAvailability,
        updatedAt: serverTimestamp(),
      })
      fixed.push(id)
    }
    return NextResponse.json({ fixed: fixed.length })
  } catch (error) {
    console.error('[admin/calendar-days] failed after', fixed.length, error)
    return NextResponse.json(
      { error: `It stopped after ${fixed.length} calendar${fixed.length === 1 ? '' : 's'}. Check again to see what is left.` },
      { status: 500 }
    )
  }
}
