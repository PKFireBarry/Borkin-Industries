import { format } from 'date-fns'

/** Marking a visit done asks the pet owner to pay, so say when it hasn't happened yet. */
export function NotStartedWarning({ startDate }: { startDate?: string }) {
  if (!startDate) return null
  const start = new Date(startDate)
  if (Number.isNaN(start.getTime()) || start.getTime() <= Date.now()) return null
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
      This visit hasn&apos;t started yet. It starts {format(start, 'EEE, MMM d')}.
    </div>
  )
}
