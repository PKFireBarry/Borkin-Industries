import { Heart, Users, type LucideIcon } from 'lucide-react'
import horse from '../photo/pets/horse-stall-teeth.jpg'
import { FeltFrame } from '@/components/felt/frame'
import { FeltSeam } from '@/components/felt/seam'
import { FeltPanel, FeltPatch } from '@/components/felt/stitch'
import { FeltHeading } from '@/components/felt/yarn'
import { Pet } from '@/components/felt/pet'
import { SchedulingRail } from '@/components/felt/scheduling-rail'

const reasons: { icon: LucideIcon; title: string; description: string; felt: string; patch: string; thread: string; ink: string }[] = [
  {
    icon: Users,
    title: 'Meet Your Sitter Before Scheduling',
    description:
      "We offer an in-home consultation before your first service for a small fee. This allows you and your pet to get comfortable with your sitter, ensuring it's the perfect fit for your furry family member's needs.",
    felt: '#fffdfb',
    patch: '#a9cbff',
    thread: '#4a72ea',
    ink: '#2f55c8',
  },
  {
    icon: Heart,
    title: 'Consistent Care from a Trusted Sitter',
    description:
      'We provide care for both small and large animals with a focus on consistent communication and daily updates. Our goal is to give you peace of mind, knowing that your furry family members are being properly cared for with the love and attention they deserve.',
    felt: '#fffdfb',
    patch: '#ffb9cd',
    thread: '#e5477c',
    ink: '#b92a5d',
  },
]

export default function WhyChooseUs() {
  return (
    <section id="why-choose-us" aria-labelledby="why-title" className="relative isolate w-full scroll-mt-20 overflow-hidden bg-[var(--felt-mint)]">
      <FeltSeam from="#efe8ff" thread="#7a4be0" />
      <div className="felt-inner">
        <FeltHeading id="why-title" title="Why Choose Our Pet Care Service?" lead="Experience the difference of professional, certified veterinary care" color="#2b8d57" light="#a5dfb8" />

        {/* The dog lies along the top edge of the second card. */}
        <div className="relative mt-56 grid gap-6 md:mt-60 md:grid-cols-2 lg:mt-64">
          <div className="absolute bottom-[calc(100%-1.5rem)] left-1/2 z-10 w-56 -translate-x-1/2 md:w-60 lg:w-64">
            <Pet who="black" sizes="260px" />
          </div>
          {reasons.map(({ icon: Icon, ...r }) => (
            <FeltPanel key={r.title} felt={r.felt} thread="#a5dfb8" className="p-7 pt-9 sm:p-9">
              <FeltPatch felt={r.patch} thread={r.thread}><Icon className="h-7 w-7" style={{ color: r.ink }} /></FeltPatch>
              <h3 className="mt-5 text-[1.7rem] leading-tight text-[var(--felt-ink)] sm:text-3xl">{r.title}</h3>
              <p className="mt-3 text-lg leading-relaxed text-[var(--felt-ink-soft)]">{r.description}</p>
            </FeltPanel>
          ))}
        </div>

        <div className="mt-20 grid items-center gap-x-14 lg:mt-24 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="text-center lg:self-end lg:text-left">
            <h3 className="text-balance text-3xl leading-tight text-[var(--felt-ink)] sm:text-4xl">Consistent Availability, Flexible Scheduling</h3>
            <p className="felt-lead mx-auto mt-3 max-w-2xl lg:mx-0">
              We understand that life happens. That&apos;s why we offer flexible scheduling options to meet your needs.
            </p>
          </div>
          <FeltFrame photo={horse} alt="A dark horse curling its lip over a wooden stall door" felt="#a5dfb8" thread="#2b8d57" tilt={2} className="mt-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0" />
          <SchedulingRail />
        </div>
      </div>
    </section>
  )
}
