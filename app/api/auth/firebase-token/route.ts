import { currentUser } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { getUserRole } from '@/lib/auth/role-helpers'
import { unauthorized } from '@/lib/auth/api-guard'
import { hasServiceKey, signToken } from '@/lib/firebase/admin-token'

/** Gives the signed-in Clerk user a Firebase sign-in with the same ID. */
export async function POST() {
  const user = await currentUser()
  if (!user) return unauthorized()
  if (!hasServiceKey()) return NextResponse.json({ token: null })

  const primary = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId)
  const claims = {
    app: true,
    role: getUserRole(user),
    clerkEmail: primary?.verification?.status === 'verified' ? primary.emailAddress : null,
  }
  try {
    return NextResponse.json({ token: await signToken(user.id, claims) })
  } catch (error) {
    console.error('[firebase] Could not sign a token:', (error as Error).message)
    return NextResponse.json({ error: 'Sign-in unavailable' }, { status: 500 })
  }
}
