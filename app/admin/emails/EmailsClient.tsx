'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import type { Recipient } from '@/lib/email/broadcast'
import { createAnnouncementEmail, type AnnouncementKind } from '@/lib/email/templates/announcement'
import { EmailFrame } from './email-frame'

const EveryEmail = dynamic(() => import('./EveryEmail'), { ssr: false, loading: () => <p className="text-sm text-muted-foreground">Loading...</p> })

interface Loaded {
  recipients: Recipient[]
  campaigns: { id: string; kind: AnnouncementKind; heading: string; createdAt: string; count: number }[]
  address: string
  me: string
  batch: number
}
interface Draft {
  kind: AnnouncementKind
  heading: string
  message: string
  buttonLabel: string
  buttonPath: string
}

const GROUPS = {
  owners: { label: 'All pet owners', fits: (p: Recipient) => p.role === 'owner' },
  upcoming: { label: 'Pet owners with a visit coming up', fits: (p: Recipient) => p.role === 'owner' && p.hasUpcoming },
  sitters: { label: 'All sitters', fits: (p: Recipient) => p.role === 'sitter' },
} as const
type Group = keyof typeof GROUPS

const PAGES = [
  ['/dashboard/contractors', 'Find a sitter and book'],
  ['/dashboard/bookings', 'My bookings'],
  ['/#services', 'Our services'],
  ['/#contact', 'Contact us'],
  ['/dashboard/contractor/gigs', 'My gigs (sitters)'],
  ['/dashboard/contractor/availability', 'My availability (sitters)'],
] as const

const EMPTY: Draft = { kind: 'news', heading: '', message: '', buttonLabel: '', buttonPath: PAGES[0][0] }
const DRAFT_KEY = 'admin-email-draft'
const people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`
const day = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', dateStyle: 'medium' })
const field = 'h-11 w-full rounded-md border bg-background px-3 text-base'

async function call(body?: unknown) {
  const response = await fetch('/api/admin/emails', body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || 'That did not work. Please try again.')
  return data
}

function Write() {
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [group, setGroup] = useState<Group>('owners')
  const [skipped, setSkipped] = useState<Set<string>>(new Set())
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  // One send. Kept after a problem, so trying again only reaches the people who missed it.
  const [run, setRun] = useState<{ id: string; total: number; done: string[]; left: string[] } | null>(null)

  const load = useCallback(() => call().then(setLoaded).catch((e) => setNote(e.message)), [])
  useEffect(() => {
    load()
    try {
      setDraft({ ...EMPTY, ...JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}') })
    } catch {
      // A draft that can't be read starts empty.
    }
  }, [load])

  const change = (part: Partial<Draft>) => {
    const next = { ...draft, ...part }
    setDraft(next)
    setAsking(false)
    setNote('')
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next))
    if (next.kind === 'offer' && group === 'sitters') setGroup('owners')
  }

  const offer = draft.kind === 'offer'
  const inGroup = (loaded?.recipients || []).filter((p) => GROUPS[group].fits(p) && (!offer || p.offers))
  const chosen = inGroup.filter((p) => !skipped.has(p.key))
  const email = useMemo(
    () => ({
      kind: draft.kind,
      heading: draft.heading,
      message: draft.message,
      ...(draft.buttonLabel.trim() && { button: { label: draft.buttonLabel.trim(), path: draft.buttonPath } }),
    }),
    [draft]
  )
  const preview = useMemo(
    () =>
      createAnnouncementEmail(
        { ...email, heading: email.heading || 'Your headline', message: email.message || 'Your message shows here as you write it.' },
        { name: 'Alex' },
        offer ? { address: loaded?.address || 'Your mailing address', unsubscribePath: '/unsubscribe' } : undefined
      ),
    [email, offer, loaded?.address]
  )
  const missingAddress = offer && loaded !== null && !loaded.address
  const written = Boolean(draft.heading.trim() && draft.message.trim()) && !missingAddress
  const locked = busy || run !== null

  async function test() {
    setBusy(true)
    setNote('')
    try {
      const { to } = await call({ action: 'test', email })
      setNote(`A test is on its way to ${to}.`)
    } catch (e) {
      setNote((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function send() {
    const current = run || { id: crypto.randomUUID(), total: chosen.length, done: [], left: chosen.map((p) => p.key) }
    setBusy(true)
    setAsking(false)
    setNote('')
    const done = [...current.done]
    const missed: string[] = []
    const size = loaded?.batch || 10
    try {
      for (let i = 0; i < current.left.length; i += size) {
        const keys = current.left.slice(i, i + size)
        setRun({ ...current, done: [...done], left: current.left.slice(i) })
        try {
          const result = await call({ action: 'send', campaignId: current.id, email, keys })
          done.push(...result.sent)
          missed.push(...result.failed)
        } catch (e) {
          // Stop here: whatever is wrong would likely stop the rest too.
          missed.push(...current.left.slice(i))
          setNote((e as Error).message)
          break
        }
      }
    } finally {
      setBusy(false)
    }
    if (missed.length) {
      setRun({ ...current, done, left: missed })
      setNote((said) => said || `${people(missed.length)} didn't get it. Try those again in a little while.`)
    } else {
      setRun(null)
      setDraft(EMPTY)
      sessionStorage.removeItem(DRAFT_KEY)
      setNote(`Sent to ${people(done.length)}.`)
    }
    load()
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <fieldset disabled={locked} className="space-y-4 rounded-lg border bg-background p-4 sm:p-6">
          <legend className="sr-only">The email</legend>
          <div role="radiogroup" aria-label="What kind of email is it?" className="grid gap-2 sm:grid-cols-2">
            {([['news', 'News', 'Holiday hours, price changes, how things work'], ['offer', 'Offer', 'Discounts and promotions']] as const).map(([kind, name, about]) => (
              <button
                key={kind}
                type="button"
                role="radio"
                aria-checked={draft.kind === kind}
                onClick={() => change({ kind })}
                className={`rounded-md border p-3 text-left ${draft.kind === kind ? 'border-primary bg-primary/10' : 'hover:bg-accent'}`}
              >
                <span className="block font-medium">{name}</span>
                <span className="block text-sm text-muted-foreground">{about}</span>
              </button>
            ))}
          </div>
          {offer ? (
            <p className="text-sm text-muted-foreground">
              Offers only go to pet owners who ticked &quot;news and offers&quot; in their profile, and carry a link to stop them.
              {missingAddress ? <strong className="mt-1 block text-foreground">The law asks for your mailing address in every offer. Once it is added to the site&apos;s settings, you can send them.</strong> : null}
            </p>
          ) : null}
          <div className="space-y-1">
            <Label htmlFor="heading">Headline</Label>
            <Input id="heading" value={draft.heading} maxLength={80} onChange={(e) => change({ heading: e.target.value })} placeholder="Our holiday hours" className="h-11 text-base" />
            <p className="break-words text-xs text-muted-foreground">Subject: {preview.subject}</p>
          </div>
          <div className="space-y-1">
            <Label htmlFor="message">Message</Label>
            <Textarea id="message" rows={8} maxLength={5000} value={draft.message} onChange={(e) => change({ message: e.target.value })} placeholder={'Write it like a note to one person.\n\nLeave an empty line between paragraphs.'} className="text-base" />
            <p className="text-xs text-muted-foreground">It already opens with &quot;Hi&quot; and their first name.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="button">Button (optional)</Label>
              <Input id="button" value={draft.buttonLabel} maxLength={40} onChange={(e) => change({ buttonLabel: e.target.value })} placeholder="Book a visit" className="h-11 text-base" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="page">Opens</Label>
              <select id="page" value={draft.buttonPath} disabled={!draft.buttonLabel.trim()} onChange={(e) => change({ buttonPath: e.target.value })} className={`${field} disabled:opacity-50`}>
                {PAGES.map(([path, name]) => <option key={path} value={path}>{name}</option>)}
              </select>
            </div>
          </div>
        </fieldset>

        <fieldset disabled={locked} className="space-y-3 rounded-lg border bg-background p-4 sm:p-6">
          <legend className="sr-only">Who gets it</legend>
          <Label htmlFor="group">Who gets it</Label>
          <select id="group" value={group} onChange={(e) => { setGroup(e.target.value as Group); setSkipped(new Set()); setAsking(false) }} className={field}>
            {(Object.keys(GROUPS) as Group[]).filter((g) => !offer || g !== 'sitters').map((g) => <option key={g} value={g}>{GROUPS[g].label}</option>)}
          </select>
          {loaded === null ? (
            <p className="text-sm text-muted-foreground">Loading the list...</p>
          ) : inGroup.length === 0 ? (
            <p className="text-sm text-muted-foreground">{offer ? 'No one here has asked for offers yet.' : 'There is no one in this group.'}</p>
          ) : (
            <details className="rounded-md border">
              <summary className="cursor-pointer px-3 py-3 text-sm font-medium">{chosen.length} of {inGroup.length} chosen. See or change who</summary>
              <ul className="max-h-72 divide-y overflow-y-auto border-t">
                {inGroup.map((p) => (
                  <li key={p.key}>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 text-sm">
                      <Checkbox
                        checked={!skipped.has(p.key)}
                        onCheckedChange={(on) => {
                          setAsking(false)
                          setSkipped((now) => {
                            const next = new Set(now)
                            if (on) next.delete(p.key)
                            else next.add(p.key)
                            return next
                          })
                        }}
                        className="h-5 w-5"
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{p.name || 'No name'}</span>
                        <span className="block truncate text-muted-foreground">{p.email}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </fieldset>

        <div className="space-y-3 rounded-lg border bg-background p-4 sm:p-6">
          {process.env.NEXT_PUBLIC_DEMO === '1' ? <p className="text-sm text-muted-foreground">This is the demo, so nothing is sent. The Demo button lists what would have gone out.</p> : null}
          {run ? <p className="text-sm font-medium">{run.done.length} of {run.total} sent</p> : null}
          <p role="status" className="text-sm font-medium empty:hidden">{note}</p>
          {asking ? (
            <>
              <p className="font-medium">Send &quot;{draft.heading.trim()}&quot; to {people(chosen.length)}?</p>
              <p className="text-sm text-muted-foreground">Everyone gets their own copy. It can&apos;t be taken back.</p>
              <div className="flex flex-wrap gap-3">
                <Button onClick={send}>Yes, send it</Button>
                <Button variant="outline" onClick={() => setAsking(false)}>Not yet</Button>
              </div>
            </>
          ) : run ? (
            <div className="flex flex-wrap gap-3">
              <Button onClick={send} disabled={busy}>{busy ? 'Sending...' : `Try the other ${run.left.length} again`}</Button>
              {!busy ? <Button variant="outline" onClick={() => { setRun(null); setNote('') }}>Stop here</Button> : null}
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => { setNote(''); setAsking(true) }} disabled={busy || !written || !chosen.length}>
                {chosen.length ? `Send to ${people(chosen.length)}` : 'Send'}
              </Button>
              <Button variant="outline" onClick={test} disabled={busy || !written}>Send a test to me</Button>
            </div>
          )}
        </div>

        {loaded?.campaigns.length ? (
          <div className="rounded-lg border bg-background p-4 sm:p-6">
            <h2 className="font-semibold">Sent before</h2>
            <ul className="mt-2 divide-y text-sm">
              {loaded.campaigns.map((c) => (
                <li key={c.id} className="flex justify-between gap-3 py-2">
                  <span className="min-w-0 break-words">{c.heading}</span>
                  <span className="shrink-0 text-muted-foreground">{day.format(new Date(c.createdAt))}, {people(c.count)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">
        <h2 className="mb-2 font-semibold">How it looks</h2>
        <div className="lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
          <EmailFrame html={preview.html} title="Preview of your email" />
        </div>
      </div>
    </div>
  )
}

export default function EmailsClient() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Emails</h1>
        <p className="text-muted-foreground">Write to your customers, or look at the emails the app sends.</p>
      </div>
      <Tabs defaultValue="write">
        <TabsList>
          <TabsTrigger value="write">Write an email</TabsTrigger>
          <TabsTrigger value="every">Every email</TabsTrigger>
        </TabsList>
        <TabsContent value="write" className="mt-4"><Write /></TabsContent>
        <TabsContent value="every" className="mt-4"><EveryEmail /></TabsContent>
      </Tabs>
    </div>
  )
}
