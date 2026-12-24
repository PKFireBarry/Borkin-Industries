import Image, { type StaticImageData } from 'next/image'
import { SettleIn } from '@/components/home/settle-in'
import { Stitch } from '@/components/felt/stitch'

/** A whole client photo in a stitched felt frame, like the one in What We Stand For. */
export function FeltFrame({ photo, alt, felt, thread, tilt, position, className = '' }: { photo: StaticImageData; alt: string; felt: string; thread: string; tilt: number; position?: string; className?: string }) {
  return (
    <SettleIn from={tilt * 2} className={`mx-auto w-full max-w-md ${className}`}>
      <div className="felt-piece rounded-[2.2rem] p-[1.35rem]" style={{ '--felt': felt, rotate: `${tilt}deg` } as React.CSSProperties}>
        <Stitch color={thread} inset={9} radius={27} width={2.4} />
        <div className="relative aspect-[4/5] overflow-hidden rounded-[1.4rem]">
          <Image src={photo} alt={alt} fill sizes="(max-width: 1024px) 90vw, 480px" className="object-cover" style={{ objectPosition: position }} />
        </div>
      </div>
    </SettleIn>
  )
}
