'use client'

import { useEffect, useState } from 'react'
import { Bath, Bird, Dog, DoorOpen, Fish, Footprints, House, Moon, PawPrint, Pill, Scissors, Tractor, Turtle, type LucideIcon } from 'lucide-react'
import { getAllPlatformServices } from '@/lib/firebase/services'
import type { PlatformService } from '@/types/service'
import { CardRail } from '@/components/home/card-rail'
import { FeltSeam } from '@/components/felt/seam'
import { FeltPanel, FeltPatch } from '@/components/felt/stitch'
import { FeltHeading } from '@/components/felt/yarn'

const tones = [
  { mid: '#a9cbff', thread: '#4a72ea', ink: '#2f55c8' },
  { mid: '#ffb9cd', thread: '#e5477c', ink: '#b92a5d' },
  { mid: '#a5dfb8', thread: '#2b8d57', ink: '#1d6d41' },
  { mid: '#cdb9fb', thread: '#7a4be0', ink: '#5b31bd' },
  { mid: '#ffdc85', thread: '#b97a05', ink: '#875600' },
]

// Services come from the database by name, so the icon is matched on words in the name.
const icons: [RegExp, LucideIcon][] = [
  [/drop/i, DoorOpen],
  [/bath|groom/i, Bath],
  [/board/i, House],
  [/exotic/i, Turtle],
  [/large|horse|farm/i, Tractor],
  [/medic/i, Pill],
  [/overnight/i, Moon],
  [/walk/i, Footprints],
  [/nail/i, Scissors],
]
const iconFor = (name: string): LucideIcon => icons.find(([pattern]) => pattern.test(name))?.[1] ?? PawPrint

const animals = [
  {
    label: 'Dogs & Cats',
    detail: 'Drop-ins, dog walks, baths, nail trims, overnight stays, and boarding support.',
    icon: Dog,
    tone: tones[1],
  },
  {
    label: 'Large Animals',
    detail: 'Large-animal care for horses and farm companions with routine checks and handling.',
    icon: Tractor,
    tone: tones[2],
  },
  {
    label: 'Exotic Animals',
    detail: 'Exotic support for reptiles and birds with careful habitat-aware handling.',
    icon: Bird,
    tone: tones[3],
  },
  {
    label: 'Aquatic & Small Pets',
    detail: 'Small-companion and aquatic routines with detail-focused care and monitoring.',
    icon: Fish,
    tone: tones[0],
  },
]

function ServiceList({ initialServices }: { initialServices?: PlatformService[] }) {
  const [services, setServices] = useState<PlatformService[]>(initialServices ?? [])
  const [isLoading, setIsLoading] = useState(!initialServices)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (initialServices) return

    async function fetchServices() {
      try {
        setIsLoading(true)
        setServices(await getAllPlatformServices())
        setError(null)
      } catch (err) {
        console.error('Failed to fetch services:', err)
        setError(err instanceof Error ? err.message : 'An unknown error occurred.')
      } finally {
        setIsLoading(false)
      }
    }

    fetchServices()
  }, [initialServices])

  if (isLoading || error || !services.length) {
    return (
      <FeltPanel thread="#ffdc85" className="mt-8 p-9 text-center">
        <p className={`text-lg font-semibold ${error ? 'text-[#b92a5d]' : 'text-[var(--felt-ink)]'}`}>
          {isLoading ? 'Loading services...' : error ? 'Could not load services' : 'No services currently available.'}
        </p>
        {!isLoading ? <p className="mt-1 text-[var(--felt-ink-soft)]">{error ?? 'Please check back later.'}</p> : null}
      </FeltPanel>
    )
  }

  return (
    <CardRail
      items={services}
      getKey={(service) => service.id}
      ariaLabel="Available services"
      gridClassName="lg:grid-cols-3"
      slideClassName="w-[82vw] max-w-[21rem]"
      bleed
      className="mt-8"
      renderItem={(service, index) => {
        const tone = tones[index % tones.length]
        const Icon = iconFor(service.name)
        return (
          <FeltPanel thread={tone.mid} className="h-[17.5rem] w-full p-7 lg:h-[16.5rem]">
            <div className="flex h-14 items-center gap-4">
              <FeltPatch felt={tone.mid} thread={tone.thread}><Icon className="h-6 w-6" style={{ color: tone.ink }} /></FeltPatch>
              <h4 data-home-display="true" className="line-clamp-2 text-[1.6rem] leading-[1.05] text-[var(--felt-ink)]">{service.name}</h4>
            </div>
            <p className="mt-4 line-clamp-6 leading-relaxed text-[var(--felt-ink-soft)]">
              {service.description || 'Core service offering. Contact us for more specific details!'}
            </p>
          </FeltPanel>
        )
      }}
    />
  )
}

export default function ServicesSection({ initialServices }: { initialServices?: PlatformService[] }) {
  return (
    <section id="services" aria-labelledby="services-title" className="relative isolate w-full scroll-mt-20 overflow-hidden bg-[var(--felt-butter)]">
      <FeltSeam from="#e2f6e8" thread="#2b8d57" />
      <div className="felt-inner">
        <FeltHeading
          id="services-title"
          title="Pet Care Services"
          lead="Explore the services available through our platform and see how each option supports your pet's routine, comfort, and care needs."
          color="#e0a020"
          light="#ffdc85"
        />

        <div className="mt-14 text-center">
          <h3 className="text-3xl text-[var(--felt-ink)] sm:text-4xl">Animals We Support</h3>
          <p className="felt-lead mx-auto mt-2 max-w-2xl">What each care track is typically focused on for families booking services.</p>
        </div>
        <CardRail
          items={animals}
          getKey={(item) => item.label}
          ariaLabel="Animals we support"
          gridClassName="lg:grid-cols-4"
          slideClassName="w-[78vw] max-w-[19rem]"
          bleed
          className="mt-8"
          renderItem={({ label, detail, icon: Icon, tone }) => (
            <FeltPanel thread={tone.mid} className="h-[16.5rem] w-full p-7 lg:h-[18.5rem] xl:h-[17rem]">
              <FeltPatch felt={tone.mid} thread={tone.thread}><Icon className="h-6 w-6" style={{ color: tone.ink }} /></FeltPatch>
              <h4 data-home-display="true" className="mt-5 text-[1.7rem] leading-none text-[var(--felt-ink)]">{label}</h4>
              <p className="mt-3 leading-relaxed text-[var(--felt-ink-soft)]">{detail}</p>
            </FeltPanel>
          )}
        />

        <div className="mt-16 lg:mt-20">
          <h3 className="text-3xl text-[var(--felt-ink)] sm:text-4xl">Available Services</h3>
          <ServiceList initialServices={initialServices} />
          <p className="mt-6 max-w-3xl leading-relaxed text-[var(--felt-ink-soft)]">
            *Medication administration requires a current veterinary prescription with your pet&apos;s name on the label. Oral medications and subcutaneous injections only.
          </p>
        </div>
      </div>
    </section>
  )
}
