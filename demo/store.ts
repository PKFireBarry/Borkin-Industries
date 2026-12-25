// The demo database: made-up starting records plus whatever the visitor has
// changed, which is kept in their own cookies (one record per cookie).
import { readCookies, writeCookie } from '@demo/jar'
import { pack, unpack } from './codec'
import { formatPersona, parsePersona, PERSONA_COOKIE, type Persona } from './persona'
import { seed } from './seed'

// A second lock behind the one in next.config.ts.
if (process.env.VERCEL_ENV === 'production') throw new Error('The demo must never run in production')

const PREFIX = 'dd'
const CHUNK = 3500
// Browsers send every cookie with every request, and the host refuses requests
// much larger than this, so the demo stops saving before that.
const MOST = 13000

function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36)
}

function changes(cookies: Record<string, string>): Map<string, any> {
  const found = new Map<string, any>()
  for (const [name, value] of Object.entries(cookies)) {
    if (!name.startsWith(PREFIX) || !name.endsWith('_0')) continue
    try {
      const count = Number(value.slice(0, value.indexOf('.')))
      let packed = value.slice(value.indexOf('.') + 1)
      for (let i = 1; i < count; i++) packed += cookies[name.slice(0, -1) + i]
      const [path, data] = JSON.parse(unpack(packed))
      found.set(path, data)
    } catch {
      // A half-written record is skipped.
    }
  }
  return found
}

export async function getPersona(): Promise<Persona> {
  return parsePersona((await readCookies())[PERSONA_COOKIE])
}

export async function setPersona(persona: Persona) {
  await writeCookie(PERSONA_COOKIE, formatPersona(persona))
}

/** Every record as it stands now, keyed by path. */
export async function allDocs(): Promise<Map<string, any>> {
  const cookies = await readCookies()
  const docs = new Map(Object.entries(seed(parsePersona(cookies[PERSONA_COOKIE]))))
  for (const [path, data] of changes(cookies)) {
    if (data === null) docs.delete(path)
    else docs.set(path, data)
  }
  addChats(docs)
  return docs
}

// The real app creates a chat while a page renders, which cannot save here.
// So every booking simply has one.
function addChats(docs: Map<string, any>) {
  for (const [path, booking] of [...docs]) {
    const [collection, id, more] = path.split('/')
    if (collection !== 'bookings' || more || docs.has(`chats/${id}`)) continue
    const client = docs.get(`clients/${booking.clientId}`)
    const started = { __ts: new Date(booking.createdAt || Date.now()).getTime() }
    docs.set(`chats/${id}`, {
      bookingId: id,
      client: { userId: booking.clientId, displayName: client?.name || 'Client', avatarUrl: '/logo.png' },
      contractor: { userId: booking.contractorId, displayName: booking.contractorName || 'Sitter', avatarUrl: '/logo.png' },
      lastMessage: null, clientUnreadMessages: 0, contractorUnreadMessages: 0,
      createdAt: started, updatedAt: started, lastMessageAt: started,
    })
  }
}

async function saveCookies(path: string, value: string | null) {
  const name = `${PREFIX}${hash(path)}_`
  const cookies = await readCookies()
  const old = Object.keys(cookies).filter((n) => n.startsWith(name))
  const others = Object.entries(cookies).reduce((sum, [n, v]) => (n.startsWith(PREFIX) && !n.startsWith(name) ? sum + n.length + v.length : sum), 0)
  if (value !== null && others + value.length > MOST) {
    throw new Error('The demo is full. Open the Demo button and choose "Start the demo over".')
  }
  const count = value === null ? 0 : Math.ceil(value.length / CHUNK)
  for (let i = 0; i < count; i++) {
    const part = value!.slice(i * CHUNK, (i + 1) * CHUNK)
    await writeCookie(name + i, i === 0 ? `${count}.${part}` : part)
  }
  for (const n of old) if (Number(n.slice(name.length)) >= count) await writeCookie(n, null)
}

/** Saves one record; null removes it. */
export async function putDoc(path: string, data: unknown) {
  await saveCookies(path, pack(JSON.stringify([path, data])))
}

/** Forgets the visitor's changes: all of them, or one person's records. */
export async function resetDocs(userId?: string) {
  const changed = changes(await readCookies())
  for (const [path, data] of changed) {
    const theirs =
      !userId || path.includes(userId) || data?.userId === userId || data?.metadata?.clerkUserId === userId
    if (theirs) await saveCookies(path, null)
  }
}

export const randomId = (prefix = '') => prefix + Math.random().toString(36).slice(2, 12)
