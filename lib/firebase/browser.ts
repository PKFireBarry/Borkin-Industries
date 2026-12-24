import { getApps } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { app } from '@/firebase'

export const inBrowser = () => typeof window !== 'undefined'

/** The visitor's database ID in the browser, if they are signed in to it. */
export function currentUid(): string | null {
  if (!inBrowser() || !getApps().length) return null
  return getAuth(app).currentUser?.uid ?? null
}

// Pages ask for the same person several times in a row; share one request.
const recent = new Map<string, { at: number; data: Promise<unknown> }>()
const RECENT_MS = 15_000

/**
 * Calls one of the app's own API routes. Records that belong to someone else are
 * read and written this way, so the server can check who is asking.
 */
export async function api<T>(url: string, body?: unknown): Promise<T> {
  if (body !== undefined) {
    recent.clear()
    return request<T>(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  }
  const key = `${currentUid()} ${url}`
  const hit = recent.get(key)
  if (hit && Date.now() - hit.at < RECENT_MS) return hit.data as Promise<T>
  const data = request<T>(url, { cache: 'no-store' })
  recent.set(key, { at: Date.now(), data })
  data.catch(() => recent.delete(key))
  return data
}

async function request<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.error || `Request failed (${response.status})`)
  return data as T
}
