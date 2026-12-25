import { cn } from '@/lib/utils'
import { BUSINESS_TIME_ZONE } from '@/lib/booking/pricing'
import { visitHasStarted, visitStart } from '@/lib/booking/visit-start'

// In the business's time zone, so it matches the booked time on the card.
const day = new Intl.DateTimeFormat('en-US', { timeZone: BUSINESS_TIME_ZONE, weekday: 'short', month: 'short', day: 'numeric' })
const clock = new Intl.DateTimeFormat('en-US', { timeZone: BUSINESS_TIME_ZONE, hour: 'numeric', minute: '2-digit' })

/** Says why Mark Complete is switched off. */
export function OpensAtStart({ booking, className }: { booking: { startDate?: string; time?: { startTime?: string } | null }; className?: string }) {
  const start = visitStart(booking)
  if (!start || visitHasStarted(booking)) return null
  return (
    <p className={cn('mt-1.5 text-center text-xs font-medium text-slate-500', className)}>
      Opens when the visit starts, {day.format(start)} at {clock.format(start)}
    </p>
  )
}
