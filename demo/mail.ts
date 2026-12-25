// The demo's outbox. The server drops each email into a short-lived cookie, and
// the browser moves it into its own storage, where there is room to keep it.
import { readCookies, writeCookie } from '@demo/jar'
import { pack, unpack } from './codec'

const PREFIX = 'dm_'
const STORE = 'demo_mail'

export interface DemoMail {
  id: string
  at: number
  to: string
  subject: string
  text: string
  /** The button in the email, as a path on this site. */
  link?: string
}

/** Server side: keep one email. */
export async function keepMail(message: { to?: unknown; subject?: string; text?: string; html?: string }) {
  const body = `${message.text || ''}\n${message.html || ''}`
  const found = body.match(/https?:\/\/[^\s"'<>]*complete-from-email[^\s"'<>]*/)?.[0]?.replace(/&amp;/g, '&')
  let link: string | undefined
  if (found) {
    const url = new URL(found)
    // Always this demo, never the address the email would have carried.
    link = url.pathname + url.search
  }
  const text = (message.text || (message.html || '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' '))
    .replace(/https?:\/\/\S*complete-from-email\S*/g, '(the button below)')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 900)
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  const mail: DemoMail = { id, at: Date.now(), to: String(message.to || ''), subject: message.subject || '', text, link }
  await writeCookie(PREFIX + id, pack(JSON.stringify(mail)))
}

/** Browser side: every email so far, newest first. */
export function readMail(): DemoMail[] {
  try {
    return JSON.parse(localStorage.getItem(STORE) || '[]')
  } catch {
    return []
  }
}

/** Browser side: move any waiting emails out of the cookies. */
export async function collectMail() {
  const waiting = Object.entries(await readCookies()).filter(([name]) => name.startsWith(PREFIX))
  if (!waiting.length) return
  const all = readMail()
  for (const [name, value] of waiting) {
    try {
      const mail: DemoMail = JSON.parse(unpack(String(value)))
      if (!all.some((m) => m.id === mail.id)) all.push(mail)
    } catch {
      // A half-written email is dropped.
    }
    await writeCookie(name, null)
  }
  all.sort((a, b) => b.at - a.at)
  localStorage.setItem(STORE, JSON.stringify(all.slice(0, 80)))
  window.dispatchEvent(new Event('demo-mail'))
}

export function clearMail() {
  localStorage.removeItem(STORE)
}
