import Image from 'next/image'
import kat from '../photo/kat.jpg'
import { FeltSeam } from '@/components/felt/seam'
import { FeltPanel } from '@/components/felt/stitch'
import { FeltHeading } from '@/components/felt/yarn'

const facts = [
  { value: '4+', label: 'Years Experience', color: '#2f55c8' },
  { value: '5000+', label: 'Hours as CVT', color: '#1d6d41' },
  { value: '11+', label: 'Trusted Families', color: '#b92a5d' },
]

export default function TeamSection() {
  return (
    <section id="team" aria-labelledby="team-title" className="relative isolate w-full scroll-mt-20 overflow-hidden bg-[var(--felt-lilac)]">
      <FeltSeam from="#ffecf2" thread="#e5477c" />
      <div className="felt-inner">
        <div className="grid items-center gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          {/* Embroidery hoop */}
          <div className="relative mx-auto w-full max-w-[21rem] pt-6 lg:max-w-[27rem]">
            <span aria-hidden="true" className="absolute left-1/2 top-0 h-12 w-9 -translate-x-1/2 rounded-md bg-[linear-gradient(180deg,#f0cf98,#c8975a)] shadow-[0_3px_5px_rgba(43,33,89,0.25)]" />
            <span aria-hidden="true" className="absolute left-1/2 top-3 h-3 w-14 -translate-x-1/2 rounded-full bg-[linear-gradient(180deg,#ffe9b5,#c99a45)]" />
            <div className="relative aspect-square rounded-full bg-[linear-gradient(140deg,#f6dcae,#d5a566_55%,#eac68d)] p-[4%] shadow-[0_26px_44px_-22px_rgba(58,45,125,0.55),inset_0_2px_2px_rgba(255,255,255,0.6)]">
              <div className="relative h-full w-full overflow-hidden rounded-full shadow-[inset_0_0_0_3px_rgba(120,78,30,0.35)]">
                <Image src={kat} alt="Kaitlyn, Founder" fill sizes="(max-width: 1024px) 336px, 432px" className="object-cover object-[50%_32%]" />
                <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute inset-0 h-full w-full">
                  <circle cx="100" cy="100" r="95" fill="none" stroke="#cdb9fb" strokeWidth="1.5" strokeDasharray="5 4.05" strokeLinecap="round" />
                </svg>
              </div>
            </div>
          </div>

          <div>
            <FeltHeading id="team-title" title="Meet the Founder" lead="Passionate about animals since childhood, dedicated to exceptional pet care" color="#7a4be0" light="#cdb9fb" align="left" />
            <FeltPanel thread="#cdb9fb" className="mt-8 p-7 sm:p-9">
              <h3 className="text-4xl text-[var(--felt-ink)]">Kaitlyn</h3>
              <p className="mt-1 font-semibold text-[var(--felt-purple)]">Founder &amp; CVT</p>
              <p className="mt-4 text-lg leading-relaxed text-[var(--felt-ink)]">
                Kaitlyn has been passionate about animals since childhood. With over 4 years of experience in veterinary care, she founded Borkin Industries to provide top-notch pet care services for your fur babies.
              </p>
              <dl className="mt-6 grid grid-cols-[1fr_1.25fr_1fr] gap-3 border-y-2 border-dashed border-[#cdb9fb] py-5">
                {facts.map((f) => (
                  <div key={f.label} className="flex flex-col-reverse justify-end">
                    <dt className="mt-1 text-sm font-medium leading-tight text-[var(--felt-ink-soft)]">{f.label}</dt>
                    <dd data-home-display="true" className="text-[1.8rem] leading-none sm:text-[2.6rem]" style={{ color: f.color }}>{f.value}</dd>
                  </div>
                ))}
              </dl>
              <blockquote className="mt-6">
                <p className="text-lg italic leading-relaxed text-[var(--felt-ink)]">
                  &quot;Every pet deserves the same level of care and attention that I would want for my own furry family members.&quot;
                </p>
                <footer className="mt-2 font-semibold text-[var(--felt-purple)]">Kaitlyn&apos;s Philosophy</footer>
              </blockquote>
            </FeltPanel>
          </div>
        </div>
      </div>
    </section>
  )
}
