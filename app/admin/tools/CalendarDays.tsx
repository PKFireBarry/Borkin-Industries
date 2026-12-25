'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'

interface Sitter {
  id: string
  name: string
  freed: string[]
  blocked: string[]
  why: string[]
}

const count = (n: number) => `${n} calendar${n === 1 ? '' : 's'}`

/** Looks first, shows every change, and saves only on a second press. */
export default function CalendarDays() {
  const [sitters, setSitters] = useState<Sitter[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [undoable, setUndoable] = useState(0)

  async function run(step: 'check' | 'fix' | 'undo') {
    setBusy(true)
    setNote('')
    try {
      const res = await fetch('/api/admin/calendar-days', step !== 'check'
        ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(step === 'undo' ? { undo: true } : { seen: sitters }) }
        : { cache: 'no-store' })
      const data = await res.json()
      if (data.sitters) setSitters(data.sitters)
      else setSitters(null)
      if (data.canUndo !== undefined) setUndoable(data.canUndo)
      if (data.error) setNote(data.error)
      else if (step === 'fix') {
        setUndoable(data.fixed)
        setNote(`Done. ${count(data.fixed)} fixed. A copy of each one from before is saved.`)
      } else if (step === 'undo') {
        setUndoable(0)
        setNote(
          `${count(data.undone)} put back.` +
            (data.changedSince.length ? ` Left alone, because they changed since the fix: ${data.changedSince.join(', ')}.` : '')
        )
      }
      else if (!data.sitters.length) setNote('Every calendar is right. There is nothing to fix.')
    } catch {
      setSitters(null)
      setNote('No answer from the server. Check again to see where it stands.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-lg border bg-background p-6">
      <h2 className="text-xl font-semibold">Evening gigs on the wrong day</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Older evening gigs were blocked a day late on sitters&apos; calendars. This finds them and moves each one to the
        right day. Checking changes nothing.
      </p>
      {!!sitters?.length && (
        <ul className="mt-4 space-y-3">
          {sitters.map((s) => (
            <li key={s.id} className="rounded-md border p-4 text-sm">
              <p className="font-medium">{s.name}</p>
              {s.why.map((t) => <p key={`w${t}`} className="mt-1 text-muted-foreground">{t}.</p>)}
              {s.freed.map((t) => <p key={`f${t}`} className="mt-1">Free up: {t}</p>)}
              {s.blocked.map((t) => <p key={`b${t}`} className="mt-1">Block: {t}</p>)}
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-4 text-sm font-medium empty:hidden">{note}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button variant={sitters?.length ? 'outline' : 'default'} onClick={() => run('check')} disabled={busy}>
          {busy ? 'Working...' : sitters?.length ? 'Check again' : 'Check calendars'}
        </Button>
        {!!sitters?.length && (
          <Button onClick={() => run('fix')} disabled={busy}>
            Fix {sitters.length === 1 ? 'this calendar' : `these ${sitters.length} calendars`}
          </Button>
        )}
        {undoable > 0 && (
          <Button variant="outline" onClick={() => run('undo')} disabled={busy}>
            Undo the last fix
          </Button>
        )}
      </div>
    </section>
  )
}
