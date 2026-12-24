import { getAuth, signInWithCustomToken } from 'firebase/auth'
import { NextResponse } from 'next/server'
import { app } from '@/firebase'
import { hasServiceKey, signToken } from '@/lib/firebase/admin-token'

export const dynamic = 'force-dynamic'

/**
 * Temporary, preview only: does the service key sign the server in? Returns an
 * error code at most, never the key or a token. Removed before this goes live.
 */
export async function GET() {
  if (process.env.VERCEL_ENV !== 'preview') return new NextResponse(null, { status: 404 })
  if (!hasServiceKey()) return NextResponse.json({ keyPresent: false, signedIn: false })
  try {
    const auth = getAuth(app)
    const token = await signToken('server', { app: true, server: true })
    const { user } = await signInWithCustomToken(auth, token)
    const { claims } = await user.getIdTokenResult()
    return NextResponse.json({ keyPresent: true, signedIn: true, serverClaim: claims.server === true })
  } catch (error) {
    const code = (error as { code?: string }).code ?? (error as Error).name
    return NextResponse.json({ keyPresent: true, signedIn: false, code })
  }
}
