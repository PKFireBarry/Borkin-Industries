import { NextResponse } from 'next/server'
import { autoReleaseSince } from '@/lib/payments/auto-release-status'

/** Tells the pages whether to show the 48-hour notice. */
export const dynamic = 'force-dynamic'
export const GET = () => NextResponse.json({ since: autoReleaseSince() })
