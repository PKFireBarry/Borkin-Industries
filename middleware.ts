import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { guard } from '@/lib/guard'

// API routes that work without a session. Everything else under /api needs one,
// and each route then checks what that user may touch.
const isPublicApi = createRouteMatcher([
  '/api/contact',
  '/api/cron/(.*)', // checks its own secret
  '/api/bookings/complete-from-email', // checks a signed link
  '/api/forms/w9-template', // the blank tax form
  '/api/preview-check', // temporary, answers on previews only
])

// Signed-out visitors are sent to sign in before these pages load.
const isSignedInArea = createRouteMatcher(['/dashboard(.*)', '/admin(.*)'])

export default clerkMiddleware(async (auth, req) => {
  // Crawler and speed checks first, before any sign-in work.
  const blocked = guard(req)
  if (blocked) return blocked

  if (req.nextUrl.pathname.startsWith('/api/') && !isPublicApi(req)) {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (isSignedInArea(req)) {
    const signIn = new URL('/sign-in', req.url)
    signIn.searchParams.set('redirect_url', req.url)
    await auth.protect({ unauthenticatedUrl: signIn.toString() })
  }
})

// Ensure the matcher is properly configured to catch the routes we want to protect
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, logo.png (common static files)
     */
    '/((?!_next/static|_next/image|favicon.ico|logo.png).*)',
  ],
}
