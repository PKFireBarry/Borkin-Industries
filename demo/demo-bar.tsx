'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { HOME, USERS, type ClientStage, type ContractorStage, type Persona, type Who } from './persona'
import { resetDocs, setPersona } from './store'

const WHO: [Who, string][] = [
  ['visitor', 'Visitor'], ['new', 'New sign-up'], ['client', 'Pet owner'], ['contractor', 'Sitter'], ['admin', 'Admin'],
]
const CLIENT: [ClientStage, string][] = [['new', 'Just signed up'], ['partial', 'No card or pet'], ['ready', 'Ready to book']]
const SITTER: [ContractorStage, string][] = [['new', 'Just signed up'], ['applied', 'Applied'], ['approved', 'Approved'], ['ready', 'Ready for jobs']]

function Row<T extends string>({ title, options, current, pick }: { title: string; options: [T, string][]; current: T; pick: (value: T) => void }) {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold text-slate-500">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={current === value}
            onClick={() => pick(value)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${current === value ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-700'}`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** The demo's own control: switch person, set how far through setup they are. */
export function DemoBar({ persona }: { persona: Persona }) {
  const [open, setOpen] = useState(false)
  // Above the phone tab bar, which only the homepage has.
  const bottom = usePathname() === '/' ? 'bottom-24 lg:bottom-4' : 'bottom-4'
  const go = async (next: Persona, forget?: string) => {
    if (forget !== undefined) await resetDocs(forget || undefined)
    await setPersona(next)
    window.location.assign(HOME[next.who])
  }
  const label = WHO.find(([w]) => w === persona.who)![1]
  return (
    <div className={`pointer-events-none fixed left-3 z-[100] flex max-w-[calc(100vw-1.5rem)] flex-col items-start gap-2 ${bottom}`}>
      {open ? (
        <div className="pointer-events-auto max-h-[60vh] w-80 max-w-full space-y-3 overflow-y-auto rounded-2xl border border-slate-300 bg-white p-4 shadow-2xl">
          <p className="text-xs text-slate-600">Made-up data. Nothing is sent or charged.</p>
          <Row title="Who are you?" options={WHO} current={persona.who} pick={(who) => go({ ...persona, who })} />
          <Row title="Pet owner is" options={CLIENT} current={persona.client} pick={(client) => go({ ...persona, who: 'client', client }, USERS.client.id)} />
          <Row title="Sitter is" options={SITTER} current={persona.contractor} pick={(contractor) => go({ ...persona, who: 'contractor', contractor }, USERS.contractor.id)} />
          <button type="button" onClick={() => go({ who: 'visitor', client: 'ready', contractor: 'ready' }, '')} className="text-xs font-semibold text-red-700 underline">
            Start the demo over
          </button>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="pointer-events-auto rounded-full border-2 border-white bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xl"
      >
        Demo: {label}
      </button>
    </div>
  )
}
