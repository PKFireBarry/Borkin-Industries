// The button in a demo email. It runs the real route, then keeps the visitor on
// this demo: the real one redirects to the site's public address.
import { NextRequest, NextResponse } from 'next/server'
import { GET as completeFromEmail } from '@/app/api/bookings/complete-from-email/route'

export async function GET(request: NextRequest) {
  const to = new URL(request.nextUrl.searchParams.get('to') || '/', request.url)
  if (to.pathname !== '/api/bookings/complete-from-email') return NextResponse.redirect(new URL('/', request.url))
  const response = await completeFromEmail(new NextRequest(new URL(to.pathname + to.search, request.url)))
  const next = new URL(response.headers.get('location') || '/', request.url)
  return NextResponse.redirect(new URL(next.pathname + next.search, request.url))
}
