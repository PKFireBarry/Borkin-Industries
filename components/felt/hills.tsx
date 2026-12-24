// The hero landscape: three felt hills, each with a stitched rim. Pets stand between the layers.
const hills = {
  back: { d: 'M0 120C160 40 330 20 520 96S860 210 1060 110S1420 10 1600 96V420H0Z', felt: '#cbbcf8', rim: '#e3d9ff', thread: '#8f73dd' },
  mid: { d: 'M0 60C180 130 330 150 540 92S900 0 1130 58S1440 170 1600 120V420H0Z', felt: '#a9d9ff', rim: '#d3ecff', thread: '#4f86d8' },
  front: { d: 'M0 96C220 20 420 10 660 62S1080 128 1280 74S1500 34 1600 52V420H0Z', felt: '#9fdcb2', rim: '#cdf1d6', thread: '#3f9f69' },
} as const

export const HILL_FRONT = hills.front.felt

export function Hill({ layer, className = '' }: { layer: keyof typeof hills; className?: string }) {
  const { d, felt, rim, thread } = hills[layer]
  const id = `felt-hill-${layer}`
  return (
    <svg aria-hidden="true" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMin slice" className={`pointer-events-none absolute left-1/2 w-[max(100%,68rem)] -translate-x-1/2 ${className}`}>
      <defs>
        <pattern id={`${id}-knit`} width="22" height="18" patternUnits="userSpaceOnUse">
          <path d="M11 18C6 14 2 8 1 1M11 18C16 14 20 8 21 1" fill="none" stroke={thread} strokeWidth="2" strokeLinecap="round" opacity="0.17" />
        </pattern>
        <pattern id={`${id}-fibers`} width="256" height="256" patternUnits="userSpaceOnUse">
          <image href="/felt/fibers.webp" width="256" height="256" />
        </pattern>
      </defs>
      <path d={d} transform="translate(0 -7)" fill="#5a4b9c" opacity="0.1" />
      <path d={d} fill={rim} />
      <path d={d} transform="translate(0 8)" fill={felt} />
      <path d={d} transform="translate(0 40)" fill={`url(#${id}-knit)`} />
      <path d={d} transform="translate(0 8)" fill={`url(#${id}-fibers)`} opacity="0.8" />
      <path d={d.split('V')[0]} transform="translate(0 25)" fill="none" stroke={thread} strokeWidth="3.4" strokeLinecap="round" strokeDasharray="13 11" />
    </svg>
  )
}

export function Cloud({ className = '' }: { className?: string }) {
  const d = 'M34 92C12 92 6 62 30 56C26 28 62 18 76 38C88 10 134 16 136 46C164 38 178 84 146 92Z'
  return (
    <svg aria-hidden="true" viewBox="0 0 184 104" className={className}>
      <path d={d} transform="translate(0 4)" fill="#b9c8ea" />
      <path d={d} fill="#fffdfb" />
      <path d={d} transform="translate(9.5 6.5) scale(0.9)" fill="none" stroke="#a9cbff" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="8 7" />
    </svg>
  )
}

export function FeltSun({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 160 160" className={className}>
      <g className="felt-spin">
        {Array.from({ length: 12 }).map((_, i) => (
          <path key={i} d="M80 8L80 26" transform={`rotate(${i * 30} 80 80)`} stroke="#f5bd3d" strokeWidth="8" strokeLinecap="round" />
        ))}
      </g>
      <circle cx="80" cy="84" r="42" fill="#e2a62d" />
      <circle cx="80" cy="80" r="42" fill="#ffd773" />
      <circle cx="80" cy="80" r="33" fill="none" stroke="#d99a1c" strokeWidth="2.8" strokeDasharray="8 7" strokeLinecap="round" />
    </svg>
  )
}

/** A yarn flower with a button center. */
export function YarnFlower({ petal, center = '#ffd773', className = '' }: { petal: string; center?: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 60 96" className={className}>
      <path d="M30 34C32 58 27 74 30 96" fill="none" stroke="#3f9f69" strokeWidth="5" strokeLinecap="round" />
      <path d="M30 72C40 70 47 62 48 54C38 55 31 62 30 72Z" fill="#5cbb82" />
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx="30" cy="13" rx="9.5" ry="12" transform={`rotate(${r} 30 28)`} fill={petal} stroke="#2b2159" strokeOpacity="0.1" strokeWidth="1.5" />
      ))}
      <circle cx="30" cy="28" r="8.5" fill={center} />
      <circle cx="27.4" cy="28" r="1.5" fill="#8a5d00" />
      <circle cx="32.6" cy="28" r="1.5" fill="#8a5d00" />
    </svg>
  )
}
