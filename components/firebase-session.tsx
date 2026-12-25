'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '@clerk/nextjs'
import { getAuth, signInWithCustomToken, signOut } from 'firebase/auth'
import { app } from '@/firebase'

const ReadyContext = createContext(false)

/** True once the database knows who the visitor is (or sign-in was skipped). */
export const useFirebaseReady = () => useContext(ReadyContext)

async function syncSession(userId: string | null | undefined) {
  const auth = getAuth(app)
  await auth.authStateReady()
  if (!userId) {
    if (auth.currentUser) await signOut(auth)
    return
  }
  // Always fetch a new token so a changed role takes effect on the next load.
  const response = await fetch('/api/auth/firebase-token', { method: 'POST' })
  if (!response.ok) throw new Error(`token request failed: ${response.status}`)
  const { token } = await response.json()
  if (token) await signInWithCustomToken(auth, token)
}

export function FirebaseSessionProvider({ children }: { children: ReactNode }) {
  const { isLoaded, userId } = useAuth()
  const [readyFor, setReadyFor] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    if (!isLoaded) return
    let active = true
    syncSession(userId)
      .catch((error) => console.error('[firebase] Sign-in failed:', error?.code || error?.message))
      .finally(() => {
        if (active) setReadyFor(userId ?? null)
      })
    return () => {
      active = false
    }
  }, [isLoaded, userId])

  const ready = isLoaded && readyFor === (userId ?? null)
  return <ReadyContext.Provider value={ready}>{children}</ReadyContext.Provider>
}

/** Holds back pages that read the database until the sign-in above has finished. */
export function FirebaseGate({ children }: { children: ReactNode }) {
  if (!useFirebaseReady()) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-slate-500">Loading…</div>
    )
  }
  return <>{children}</>
}
