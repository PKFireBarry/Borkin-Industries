// Emails the team writes and sends to many people from the admin page. Everyone gets
// their own copy, so nobody sees another person's address.
import { arrayUnion, collection, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '@/firebase'
import { unsubscribeQuery } from '@/lib/auth/unsubscribe'
import { getAllBookings } from '@/lib/firebase/bookings'
import { getAllClients } from '@/lib/firebase/clients'
import { getAllContractors } from '@/lib/firebase/contractors'
import { getBaseAppUrl } from '@/lib/utils'
import { deliver } from './notifications'
import { createAnnouncementEmail, type Announcement } from './templates'

export const BATCH = 10

export interface Recipient {
  /** "client:id" or "contractor:id" */
  key: string
  role: 'owner' | 'sitter'
  name: string
  email: string
  offers: boolean
  hasUpcoming: boolean
}

export interface Campaign extends Announcement {
  id: string
  createdAt: string
  createdBy: string
  /** Who has it, by key. Kept so a second try never reaches the same person twice. */
  sent: string[]
}

/** Offers need the business's mailing address in them. Until it is set, they can't be sent. */
export const mailingAddress = () => (process.env.BUSINESS_MAILING_ADDRESS || '').trim()

/** Everyone the team can write to: pet owners and approved sitters who are not banned, once per address. */
export async function listRecipients(): Promise<Recipient[]> {
  const [clients, contractors, bookings, bannedClients, bannedContractors] = await Promise.all([
    getAllClients(),
    getAllContractors(),
    getAllBookings(),
    getDocs(collection(db, 'banned_clients')),
    getDocs(collection(db, 'banned_contractors')),
  ])
  const banned = new Set([...bannedClients.docs, ...bannedContractors.docs].map((d) => d.id))
  const now = Date.now()
  const upcoming = new Set(
    bookings
      .filter((b) => (b.status === 'approved' || b.status === 'pending') && Date.parse(b.endDate) >= now)
      .flatMap((b) => [b.clientId, b.contractorId])
  )
  const people: Recipient[] = [
    ...clients
      .filter((c) => !(c as { isBanned?: boolean }).isBanned && !banned.has(c.id))
      .map((c) => ({ key: `client:${c.id}`, role: 'owner' as const, name: c.name || '', email: c.email || '', offers: c.newsEmails === true, hasUpcoming: upcoming.has(c.id) })),
    ...contractors
      .filter((c) => c.application?.status === 'approved' && !banned.has(c.id))
      .map((c) => ({ key: `contractor:${c.id}`, role: 'sitter' as const, name: c.name || '', email: c.email || '', offers: false, hasUpcoming: upcoming.has(c.id) })),
  ]
  const seen = new Set<string>()
  return people.filter((p) => {
    const address = `${p.role} ${p.email.trim().toLowerCase()}`
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim()) || seen.has(address)) return false
    seen.add(address)
    return true
  })
}

/** Checks what the page sent. Returns the clean email, or what is wrong with it. */
export function readAnnouncement(input: unknown): Announcement | string {
  const { kind, heading, message, button } = (input || {}) as Partial<Announcement>
  if (kind !== 'news' && kind !== 'offer') return 'Choose what kind of email this is.'
  if (typeof heading !== 'string' || !heading.trim()) return 'Add a headline.'
  if (typeof message !== 'string' || !message.trim()) return 'Write the message.'
  if (heading.length > 80) return 'The headline is too long. Keep it under 80 characters.'
  if (message.length > 5000) return 'The message is too long. Keep it under 5,000 characters.'
  const clean: Announcement = { kind, heading: heading.trim(), message: message.trim() }
  if (button?.label?.trim()) {
    // A page of this site only, so a mistyped address can't go out to everyone.
    if (typeof button.path !== 'string' || !/^\/(?!\/)[\w\-/#?=&]*$/.test(button.path)) return 'Choose which page the button opens.'
    clean.button = { label: button.label.trim().slice(0, 40), path: button.path }
  }
  return clean
}

export async function sendOne(announcement: Announcement, person: { key?: string; name: string; email: string }) {
  const clientId = person.key?.startsWith('client:') ? person.key.slice('client:'.length) : ''
  const query = announcement.kind === 'offer' ? unsubscribeQuery(clientId || 'test') : ''
  const email = createAnnouncementEmail(announcement, person, query ? { address: mailingAddress(), unsubscribePath: `/unsubscribe${query}` } : undefined)
  await deliver(person.email, email, query ? { unsubscribeUrl: `${getBaseAppUrl()}/api/email/unsubscribe${query}` } : {})
}

/** Sends one batch and records each person as it goes, so an interrupted send can carry on. */
export async function sendBatch(campaignId: string, announcement: Announcement, keys: string[], sender: string) {
  const ref = doc(db, 'email_campaigns', campaignId)
  const saved = (await getDoc(ref)).data() as Campaign | undefined
  if (!saved) {
    await setDoc(ref, { ...announcement, createdAt: new Date().toISOString(), createdBy: sender, sent: [] })
  }
  // The text is fixed by the first batch, so everyone gets the same email.
  const text = saved ? (readAnnouncement(saved) as Announcement) : announcement
  const already = new Set(saved?.sent || [])
  const people = new Map((await listRecipients()).map((p) => [p.key, p]))

  const result = { sent: [] as string[], failed: [] as string[] }
  for (const key of [...new Set(keys)]) {
    const person = people.get(key)
    if (already.has(key)) {
      result.sent.push(key)
      continue
    }
    // Checked here as well as on the page: offers only reach people who said yes.
    if (!person || (text.kind === 'offer' && !person.offers)) {
      result.failed.push(key)
      continue
    }
    try {
      await sendOne(text, person)
      await updateDoc(ref, { sent: arrayUnion(key) })
      result.sent.push(key)
    } catch (error) {
      console.error(`[broadcast] ${campaignId} ${key}:`, error)
      result.failed.push(key)
    }
  }
  return result
}

export async function listCampaigns(): Promise<Campaign[]> {
  const snapshot = await getDocs(collection(db, 'email_campaigns'))
  return snapshot.docs
    .map((d) => ({ ...(d.data() as Campaign), id: d.id }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20)
}
