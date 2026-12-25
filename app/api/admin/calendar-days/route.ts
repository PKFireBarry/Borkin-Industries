import { NextRequest, NextResponse } from 'next/server'
import { collection, doc, getDocs, query, serverTimestamp, updateDoc, where } from 'firebase/firestore'
import { db } from '@/firebase'
import { forbidden, getCaller, unauthorized } from '@/lib/auth/api-guard'
import { repairedCalendar, sameCalendar, type Calendar } from '@/lib/booking/calendar'
import { getAllContractors } from '@/lib/firebase/contractors'
import type { Booking } from '@/types/booking'
import type { Contractor } from '@/types/contractor'

/**
 * One-time repair for evening gigs that were blocked a day late on sitters' calendars.
 * GET only looks. POST saves, and only if the list is still the one the admin saw.
 * Each calendar is copied before it changes, and POST with undo puts the copies back.
 */
type Fixed = Contractor & { calendarBeforeFix?: { before: Required<Calendar>; after: Required<Calendar> } | null }

const canUndo = (sitters: Fixed[]) => sitters.filter((s) => s.calendarBeforeFix)

const calendarOf = (sitter: Fixed): Required<Calendar> => ({
  unavailableDates: sitter.availability?.unavailableDates || [],
  dailyAvailability: sitter.availability?.dailyAvailability || [],
})

const save = (id: string, calendar: Required<Calendar>, copy: Fixed['calendarBeforeFix']) =>
  updateDoc(doc(db, 'contractors', id), {
    'availability.unavailableDates': calendar.unavailableDates,
    'availability.dailyAvailability': calendar.dailyAvailability,
    calendarBeforeFix: copy,
    updatedAt: serverTimestamp(),
  })

async function findRepairs(sitters: Fixed[]) {
  const gigs = await getDocs(query(collection(db, 'bookings'), where('status', 'in', ['approved', 'completed'])))
  const accepted = gigs.docs.map((d) => ({ id: d.id, ...d.data() }) as Booking)
  return sitters.flatMap((sitter) => {
    const fix = repairedCalendar(sitter.availability, accepted.filter((b) => b.contractorId === sitter.id))
    return fix ? [{ id: sitter.id, name: sitter.name || 'Unnamed sitter', before: calendarOf(sitter), ...fix }] : []
  })
}

const listed = (repairs: Awaited<ReturnType<typeof findRepairs>>) =>
  repairs.map(({ id, name, freed, blocked, why }) => ({ id, name, freed, blocked, why }))

async function guard() {
  const caller = await getCaller()
  return !caller ? unauthorized() : caller.isAdmin ? null : forbidden()
}

export async function GET() {
  try {
    const refused = await guard()
    if (refused) return refused
    const sitters: Fixed[] = await getAllContractors()
    return NextResponse.json({ sitters: listed(await findRepairs(sitters)), canUndo: canUndo(sitters).length })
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
    const { seen, undo } = await request.json()
    const everyone: Fixed[] = await getAllContractors()

    if (undo) {
      const changedSince: string[] = []
      for (const sitter of canUndo(everyone)) {
        const { before, after } = sitter.calendarBeforeFix!
        // A calendar that moved on since the fix is left alone, so no newer gig or block is lost.
        if (!sameCalendar(sitter.availability, after)) {
          changedSince.push(sitter.name || 'Unnamed sitter')
          continue
        }
        await save(sitter.id, before, null)
        fixed.push(sitter.id)
      }
      return NextResponse.json({ undone: fixed.length, changedSince })
    }

    const repairs = await findRepairs(everyone)
    const sitters = listed(repairs)
    if (JSON.stringify(seen) !== JSON.stringify(sitters)) {
      return NextResponse.json(
        { error: 'A calendar changed since you looked. Nothing was saved. Here is the new list.', sitters },
        { status: 409 }
      )
    }
    for (const { id, before, next } of repairs) {
      await save(id, next, { before, after: next })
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
