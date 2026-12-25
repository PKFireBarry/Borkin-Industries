/** A hand-laid strand of yarn under a heading. */
export function YarnUnderline({ color, light, className = '' }: { color: string; light: string; className?: string }) {
  const d = 'M6 15C40 5 74 22 112 13S186 6 214 14s26 -13 12 -11s-8 18 22 12s44 -6 66 -3'
  return (
    <svg aria-hidden="true" viewBox="0 0 322 28" className={`h-6 w-64 sm:h-7 sm:w-80 ${className}`} fill="none" strokeLinecap="round">
      <path d={d} stroke={color} strokeWidth="6.5" />
      <path d={d} stroke={light} strokeWidth="3.6" strokeDasharray="2.2 5.4" strokeLinecap="butt" opacity="0.85" />
    </svg>
  )
}

/** Section heading with its yarn underline. */
export function FeltHeading({ id, title, lead, color, light, align = 'center' }: { id: string; title: string; lead?: string; color: string; light: string; align?: 'center' | 'left' }) {
  const centered = align === 'center'
  return (
    <div className={centered ? 'mx-auto max-w-3xl text-center' : 'max-w-2xl'}>
      <h2 id={id} className="felt-heading">{title}</h2>
      <YarnUnderline color={color} light={light} className={`mt-3 ${centered ? 'mx-auto' : ''}`} />
      {lead ? <p className={`felt-lead mt-4 ${centered ? 'mx-auto max-w-2xl' : ''}`}>{lead}</p> : null}
    </div>
  )
}
