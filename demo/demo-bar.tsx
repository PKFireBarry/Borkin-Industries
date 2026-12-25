'use client'

import { useEffect, useState } from 'react'
import { HOME, USERS, type ClientStage, type ContractorStage, type Persona, type Who } from './persona'
import { resetDocs, setPersona } from './store'
import { buildEmail } from '@/lib/email/layout'
import { clearMail, collectMail, readMail, type DemoMail } from './mail'
import { jumpAhead, openVisits, startVisitNow, type OpenVisit } from './time'

// Emails arrive as cookies on a response, so they are collected as soon as it lands.
let watching = false
function watchMail() {
  if (watching) return
  watching = true
  const send = window.fetch.bind(window)
  window.fetch = async (...args) => {
    const response = await send(...args)
    await collectMail()
    return response
  }
  setInterval(collectMail, 1000)
}

const when = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const small = 'rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50'

function Time() {
  const [visits, setVisits] = useState<OpenVisit[]>([])
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    openVisits().then(setVisits)
  }, [])
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    try {
      await action()
      await collectMail()
      window.location.reload()
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'That did not work')
      setBusy(false)
    }
  }
  return (
    <div>
      <p className="mb-1 text-xs font-semibold text-slate-500">Skip time</p>
      <div className="flex gap-1.5">
        {[1, 2].map((days) => (
          <button
            key={days}
            type="button"
            disabled={busy}
            className={small}
            onClick={() => run(async () => {
              await jumpAhead(days)
              const response = await fetch('/api/demo/daily-job', { method: 'POST' })
              if (!response.ok) throw new Error('The daily payment job failed')
            })}
          >
            Jump ahead {days * 24} hours
          </button>
        ))}
      </div>
      <p className="mt-1 text-[11px] text-slate-500">Also runs the daily payment job.</p>
      {visits.map((visit) => (
        <div key={visit.id} className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-700">
          <span className="min-w-0">
            <span className="font-semibold">{visit.label}</span>
            <br />
            {visit.start ? when.format(visit.start) : ''} · {visit.status}
          </span>
          {visit.start > Date.now() ? (
            <button type="button" disabled={busy} className={small} onClick={() => run(() => startVisitNow(visit.id))}>
              Start now
            </button>
          ) : (
            <span className="text-slate-500">Started</span>
          )}
        </div>
      ))}
    </div>
  )
}

function Mail({ close }: { close: () => void }) {
  const [mail, setMail] = useState<DemoMail[]>([])
  const [shown, setShown] = useState<DemoMail | null>(null)
  useEffect(() => {
    const load = () => setMail(readMail())
    load()
    window.addEventListener('demo-mail', load)
    return () => window.removeEventListener('demo-mail', load)
  }, [])
  return (
    <div className="pointer-events-auto max-h-[70vh] w-[26rem] max-w-full space-y-2 overflow-y-auto rounded-2xl border border-slate-300 bg-white p-4 shadow-2xl">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-500">Emails that would have been sent ({mail.length})</p>
        <button type="button" onClick={close} className={small}>Back</button>
      </div>
      {mail.length === 0 ? <p className="text-xs text-slate-600">None yet. Book, accept or cancel a visit.</p> : null}
      {shown?.content ? (
        <div className="fixed inset-0 z-[110] flex flex-col bg-slate-900/70 p-3 sm:p-6">
          <button type="button" onClick={() => setShown(null)} className={`${small} mx-auto mb-3 bg-white`}>Close</button>
          <iframe title={shown.subject} srcDoc={buildEmail(shown.content).html} sandbox="allow-popups allow-popups-to-escape-sandbox" className="mx-auto h-full w-full max-w-[660px] rounded-2xl border-0 bg-white" />
        </div>
      ) : null}
      {mail.map((m) => m.content ? (
        <button key={m.id} type="button" onClick={() => setShown(m)} className="block w-full rounded-xl border border-slate-200 p-2 text-left text-xs text-slate-700">
          <span className="font-semibold">{m.subject}</span>
          <br />
          To {m.to} · {when.format(m.at)}
        </button>
      ) : (
        <details key={m.id} className="rounded-xl border border-slate-200 p-2 text-xs text-slate-700">
          <summary className="cursor-pointer">
            <span className="font-semibold">{m.subject}</span>
            <br />
            To {m.to} · {when.format(m.at)}
          </summary>
          <p className="mt-2 whitespace-pre-wrap break-words">{m.text}</p>
          {m.link ? (
            <a href={`/demo/email-button?to=${encodeURIComponent(m.link)}`} className="mt-2 inline-block rounded-full bg-slate-900 px-3 py-1.5 font-semibold text-white">
              Open the email&apos;s button
            </a>
          ) : null}
        </details>
      ))}
    </div>
  )
}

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
  const [open, setOpen] = useState<false | 'menu' | 'mail'>(false)
  useEffect(() => {
    watchMail()
    collectMail()
  }, [])
  const go = async (next: Persona, forget?: string) => {
    if (forget !== undefined) await resetDocs(forget || undefined)
    if (forget === '') clearMail()
    await setPersona(next)
    window.location.assign(HOME[next.who])
  }
  const label = WHO.find(([w]) => w === persona.who)![1]
  return (
    <div className="pointer-events-none fixed bottom-4 left-3 z-[100] flex max-w-[calc(100vw-1.5rem)] flex-col items-start gap-2">
      {open === 'mail' ? <Mail close={() => setOpen('menu')} /> : null}
      {open === 'menu' ? (
        <div className="pointer-events-auto max-h-[70vh] w-80 max-w-full space-y-3 overflow-y-auto rounded-2xl border border-slate-300 bg-white p-4 shadow-2xl">
          <p className="text-xs text-slate-600">Made-up data. Nothing is sent or charged.</p>
          <Row title="Who are you?" options={WHO} current={persona.who} pick={(who) => go({ ...persona, who })} />
          <Row title="Pet owner is" options={CLIENT} current={persona.client} pick={(client) => go({ ...persona, who: 'client', client }, USERS.client.id)} />
          <Row title="Sitter is" options={SITTER} current={persona.contractor} pick={(contractor) => go({ ...persona, who: 'contractor', contractor }, USERS.contractor.id)} />
          <button type="button" onClick={() => setOpen('mail')} className={small}>
            Emails
          </button>
          {persona.who === 'visitor' || persona.who === 'new' ? null : <Time />}
          <button type="button" onClick={() => go({ who: 'visitor', client: 'ready', contractor: 'ready' }, '')} className="text-xs font-semibold text-red-700 underline">
            Start the demo over
          </button>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen(open ? false : 'menu')}
        aria-expanded={open !== false}
        className="pointer-events-auto rounded-full border-2 border-white bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xl"
      >
        Demo: {label}
      </button>
    </div>
  )
}
