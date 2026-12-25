import { getAuth, signInWithCustomToken } from 'firebase/auth'
import { app } from '@/firebase'
import { hasServiceKey, signToken } from '@/lib/firebase/admin-token'

/**
 * Server only. The database rules refuse anyone who is not signed in, so every
 * server route, action and page awaits this before it reads or writes.
 * Without the service key it does nothing, so the site keeps working until the
 * key is added and the new rules are published.
 */
const SERVER_UID = 'server'
let pending: Promise<void> | null = null

export async function ensureServerSession(): Promise<void> {
  if (!hasServiceKey()) return
  const auth = getAuth(app)
  if (auth.currentUser?.uid === SERVER_UID) return
  pending ??= signToken(SERVER_UID, { app: true, server: true })
    .then(async (token) => {
      await signInWithCustomToken(auth, token)
    })
    .catch((error) => {
      console.error('[firebase] Server sign-in failed:', error?.code || error?.message)
    })
    .finally(() => {
      pending = null
    })
  await pending
}
