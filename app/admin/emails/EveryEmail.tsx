'use client'

import { useMemo, useState } from 'react'
import { sampleEmails } from '@/lib/email/samples'
import { EmailFrame } from './email-frame'

/** Every email the app sends by itself, filled in with made-up people. */
export default function EveryEmail() {
  const samples = useMemo(sampleEmails, [])
  const [id, setId] = useState(samples[0].id)
  const shown = samples.find((s) => s.id === id) || samples[0]
  const groups = [...new Set(samples.map((s) => s.to))]

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">These go out on their own. The names and bookings here are made up.</p>
        <label className="block text-sm font-medium lg:hidden">
          Email
          <select value={id} onChange={(e) => setId(e.target.value)} className="mt-1 h-11 w-full rounded-md border bg-background px-3 text-base">
            {groups.map((to) => (
              <optgroup key={to} label={`To: ${to}`}>
                {samples.filter((s) => s.to === to).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        {groups.map((to) => (
          <div key={to} className="hidden lg:block">
            <p className="mb-1 text-xs font-semibold text-muted-foreground">To: {to}</p>
            {samples.filter((s) => s.to === to).map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={s.id === id}
                onClick={() => setId(s.id)}
                className={`block w-full rounded-md px-3 py-2 text-left text-sm ${s.id === id ? 'bg-primary/10 font-medium text-primary' : 'hover:bg-accent'}`}
              >
                {s.name}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="min-w-0">
        <p className="mb-3 break-words text-sm">
          <span className="text-muted-foreground">Subject:</span> {shown.email.subject}
        </p>
        <EmailFrame key={shown.id} html={shown.email.html} title={shown.name} />
      </div>
    </div>
  )
}
