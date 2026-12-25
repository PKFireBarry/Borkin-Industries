import type { ReactNode } from 'react'

/** A running stitch just inside the edge of a felt piece. */
export function Stitch({ inset = 9, radius = 22, color, width = 2 }: { inset?: number; radius?: number; color: string; width?: number }) {
  return (
    <svg
      aria-hidden="true"
      className="felt-stitch"
      style={{ inset, width: `calc(100% - ${inset * 2}px)`, height: `calc(100% - ${inset * 2}px)` }}
    >
      <rect width="100%" height="100%" rx={radius} fill="none" stroke={color} strokeWidth={width} strokeDasharray="9 7" strokeLinecap="round" />
    </svg>
  )
}

/** A felt panel with a stitched edge. */
export function FeltPanel({
  felt = 'var(--felt-white)',
  thread = 'var(--felt-lilac-mid)',
  className = '',
  children,
}: {
  felt?: string
  thread?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`felt-piece rounded-[1.9rem] ${className}`} style={{ '--felt': felt } as React.CSSProperties}>
      <Stitch color={thread} />
      {children}
    </div>
  )
}

/** A round felt patch that holds an icon. */
export function FeltPatch({ felt, thread, className = 'h-14 w-14', children }: { felt: string; thread: string; className?: string; children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className={`felt-piece inline-flex shrink-0 items-center justify-center rounded-full ${className}`}
      style={{ '--felt': felt } as React.CSSProperties}
    >
      <svg className="felt-stitch" style={{ inset: 4, width: 'calc(100% - 8px)', height: 'calc(100% - 8px)' }} viewBox="0 0 48 48">
        <circle cx="24" cy="24" r="23" fill="none" stroke={thread} strokeWidth="1.6" strokeDasharray="5 4.03" strokeLinecap="round" />
      </svg>
      {children}
    </span>
  )
}
