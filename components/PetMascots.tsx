/** Original puppy and kitten drawings that peek over the top of a card. */
const ink = '#3b2a4a'

export function Puppy({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 92" className={className} aria-hidden="true">
      <g stroke={ink} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M31 26C12 22 3 45 11 64c6 12 20 8 25-6z" fill="#b9774a" />
        <path d="M89 26c19-4 28 19 20 38-6 12-20 8-25-6z" fill="#b9774a" />
        <path d="M60 12c27 0 39 20 39 44 0 20-12 32-39 32S21 76 21 56c0-24 12-44 39-44z" fill="#ffd9a8" />
        <ellipse cx="60" cy="68" rx="19" ry="15" fill="#fff4e4" />
        <path d="M60 68v8m-8 2q8 6 16 0" fill="none" />
        <ellipse cx="60" cy="62" rx="7" ry="5" fill={ink} />
        <ellipse cx="44" cy="46" rx="4.5" ry="6" fill={ink} />
        <ellipse cx="76" cy="46" rx="4.5" ry="6" fill={ink} />
        {/* paws resting on the edge */}
        <rect x="14" y="76" width="26" height="14" rx="7" fill="#ffd9a8" />
        <rect x="80" y="76" width="26" height="14" rx="7" fill="#ffd9a8" />
      </g>
      <g fill="#ff8fb1" opacity="0.7">
        <circle cx="33" cy="60" r="5" />
        <circle cx="87" cy="60" r="5" />
      </g>
      <g fill="#fff">
        <circle cx="45.5" cy="43.5" r="1.8" />
        <circle cx="77.5" cy="43.5" r="1.8" />
      </g>
    </svg>
  )
}

export function Kitten({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 92" className={className} aria-hidden="true">
      <g stroke={ink} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M24 48 24 8l26 16q10-3 20 0L96 8v40c4 26-10 40-36 40S20 74 24 48z" fill="#c9b6ff" />
        <path d="M31 22v13l10-8zM89 22v13l-10-8z" fill="#ff9ec4" strokeWidth="3" />
        <path d="M60 62v6m0 0q-5 8-12 2m12-2q5 8 12 2" fill="none" />
        <path d="M55 58h10l-5 6z" fill="#ff7aa8" />
        <path d="M34 62 12 58m22 10-20 5m72-11 22-4m-22 10 20 5" fill="none" strokeWidth="3" />
        <ellipse cx="44" cy="47" rx="4.5" ry="6" fill={ink} />
        <ellipse cx="76" cy="47" rx="4.5" ry="6" fill={ink} />
        <rect x="16" y="76" width="26" height="14" rx="7" fill="#c9b6ff" />
        <rect x="78" y="76" width="26" height="14" rx="7" fill="#c9b6ff" />
      </g>
      <g fill="#fff">
        <circle cx="45.5" cy="44.5" r="1.8" />
        <circle cx="77.5" cy="44.5" r="1.8" />
      </g>
    </svg>
  )
}
