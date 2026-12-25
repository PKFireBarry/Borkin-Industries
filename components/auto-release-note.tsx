'use client'

import { useEffect, useState } from 'react'
import { Clock } from 'lucide-react'
import { cn } from '@/lib/utils'

const HOURS_48 = 48 * 60 * 60 * 1000
let asked: Promise<number | null> | null = null

/** Asks once per visit. Any trouble counts as off, so the notice never promises what may not happen. */
function useAutoReleaseSince() {
  const [since, setSince] = useState<number | null>(null)
  useEffect(() => {
    asked ??= fetch('/api/payments/auto-release')
      .then((res) => (res.ok ? res.json() : { since: null }))
      .then((data) => (typeof data.since === 'number' ? data.since : null))
      .catch(() => null)
    let shown = true
    asked.then((value) => shown && setSince(value))
    return () => { shown = false }
  }, [])
  return since
}

interface AutoReleaseNoteProps {
  /** Who reads it. */
  reader: 'owner' | 'sitter'
  /** A visit the sitter has marked done: gives the owner the time they have until. */
  doneVisit?: { contractorCompletedAt?: string | null; autoReleaseError?: unknown }
  className?: string
}

/** The 48-hour payment notice. Shows only while the automatic release is switched on. */
export function AutoReleaseNote({ reader, doneVisit, className }: AutoReleaseNoteProps) {
  const since = useAutoReleaseSince()
  if (since === null) return null

  let text =
    reader === 'owner'
      ? 'After the sitter marks a visit complete, you have 48 hours to confirm it. If you don’t, the payment is released automatically. We’ll email you first.'
      : 'If the client doesn’t confirm within 48 hours, the payment is released to you automatically.'
  if (doneVisit) {
    const done = Date.parse(doneVisit.contractorCompletedAt || '')
    // The daily run leaves these for a person.
    if (Number.isNaN(done) || done < since || doneVisit.autoReleaseError) return null
    const until = new Date(done + HOURS_48).toLocaleString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York',
    })
    text = `Your sitter marked this visit complete. Please release the payment by ${until}. After that, it’s released automatically.`
  }

  return (
    <p className={cn('flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-left text-xs text-blue-900 sm:text-sm', className)}>
      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden />
      <span>{text}</span>
    </p>
  )
}
