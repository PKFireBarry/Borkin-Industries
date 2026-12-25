import { readStartDate } from './auto-release'

/**
 * Whether unconfirmed payments really are released on their own right now, and for
 * visits marked done since when. The daily run refuses to work without its secret,
 * so both settings have to be there. Null means it is off, and nothing on the site
 * may promise it.
 */
export function autoReleaseSince(now = Date.now()): number | null {
  const from = readStartDate(process.env.AUTO_RELEASE_FROM)
  return process.env.CRON_SECRET && from !== null && from <= now ? from : null
}
