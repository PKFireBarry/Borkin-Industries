import Image from 'next/image'

const pets = {
  black: { src: '/pets/black-dog.webp', width: 636, height: 660, alt: 'A black and white dog with its front paws stretched out' },
} as const

/** A real client pet, cut out and backed with stitched felt. */
export function Pet({ who, className = '', sizes = '240px', priority = false }: { who: keyof typeof pets; className?: string; sizes?: string; priority?: boolean }) {
  const pet = pets[who]
  return (
    <div className={`felt-pet felt-pet-hover ${className}`}>
      <Image src={pet.src} alt={pet.alt} width={pet.width} height={pet.height} sizes={sizes} priority={priority} className="h-auto w-full select-none" draggable={false} />
    </div>
  )
}
