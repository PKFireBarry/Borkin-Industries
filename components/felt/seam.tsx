// Every section owns one seam, at its top, in the color of the section above it.
const CREST = 'M0 20q80 -17 160 0t160 0t160 0t160 0'

export function FeltSeam({ from, thread, edge = '#5a4b9c' }: { from: string; thread: string; edge?: string }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="46" viewBox="0 0 640 46"><path d="${CREST}V-40H0Z" transform="translate(0 13)" fill="${edge}" opacity=".13"/><path d="${CREST}V-40H0Z" transform="translate(0 10)" fill="${from}"/><path d="${CREST}V-40H0Z" transform="translate(0 10)" fill="${edge}" opacity=".16"/><path d="${CREST}V-40H0Z" transform="translate(0 6)" fill="${from}"/><path d="${CREST}" transform="translate(0 -4)" pathLength="640" fill="none" stroke="${thread}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="9 7"/></svg>`

  return (
    <div aria-hidden="true" className="felt-seam">
      <div className="felt-seam-tile" style={{ backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")` }} />
    </div>
  )
}
