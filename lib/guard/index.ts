import { NextResponse, type NextRequest } from 'next/server'
import { AI_TRAINING_CRAWLERS, API_LIMITS, EXEMPT_PREFIXES } from './config'
import { SlidingWindowCounter } from './windows'

const counters = API_LIMITS.map(rule => ({
  prefix: rule.prefix,
  counter: new SlidingWindowCounter(rule.limits, 20_000),
}))

const trainingCrawlers = AI_TRAINING_CRAWLERS.map(name => name.toLowerCase())

function clientIp(req: NextRequest): string | null {
  const real = req.headers.get('x-real-ip')
  if (real) return real.trim()
  return req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? null
}

/** Returns a response that stops the request, or null to let it through. */
export function guard(req: NextRequest): NextResponse | null {
  const path = req.nextUrl.pathname
  if (path === '/robots.txt') return null

  const userAgent = (req.headers.get('user-agent') ?? '').toLowerCase()
  if (trainingCrawlers.some(name => userAgent.includes(name))) {
    return new NextResponse('Crawling this site for AI training is not allowed. See /robots.txt.', { status: 403 })
  }

  if (!path.startsWith('/api/') || EXEMPT_PREFIXES.some(p => path.startsWith(p))) return null

  const ip = clientIp(req)
  const rule = counters.find(c => path.startsWith(c.prefix))
  if (!ip || !rule) return null

  const exceeded = rule.counter.hit(ip)
  if (!exceeded) return null

  return NextResponse.json(
    { error: 'Too many requests. Please wait a few minutes and try again.' },
    { status: 429, headers: { 'Retry-After': String(Math.ceil(exceeded.windowMs / 1000)) } }
  )
}
