import { isOvernightName } from './pricing'

/**
 * A bath or nail trim booked with an overnight stay has no time of its own.
 * This gives the one line that tells both sides so, or null when it doesn't apply.
 * The booking form and the sitter's booking email both use it.
 */
export function stayExtrasNote(services: { name?: string }[] = []): string | null {
  const names = services.map((s) => s.name || '')
  if (!names.some((name) => isOvernightName(name))) return null
  const extras = [
    names.some((name) => /\bbath/i.test(name)) && 'bath',
    names.some((name) => /\bnail/i.test(name)) && 'nail trim',
  ].filter(Boolean)
  return extras.length ? `The ${extras.join(' and ')} can be done at any time during the overnight stay.` : null
}

/** The services that take up time of their own: with an overnight stay, a bath or nail trim fits inside it. */
export function withOwnTime<T extends { name?: string }>(services: T[]): T[] {
  if (!stayExtrasNote(services)) return services
  return services.filter((s) => isOvernightName(s.name || '') || !/\b(bath|nail)/i.test(s.name || ''))
}
