import Image from 'next/image'
import { Heart, Shield } from 'lucide-react'
import charlie from '../photo/charlie.jpg'
import { SettleIn } from '@/components/home/settle-in'
import { HILL_FRONT } from '@/components/felt/hills'
import { FeltSeam } from '@/components/felt/seam'
import { FeltPanel, FeltPatch, Stitch } from '@/components/felt/stitch'
import { FeltHeading } from '@/components/felt/yarn'

function About() {
  return (
    <section aria-labelledby="about-title" className="relative isolate w-full overflow-hidden bg-[var(--felt-pink)]">
      <FeltSeam from={HILL_FRONT} thread="#3f9f69" />
      <div className="felt-inner">
        <FeltHeading id="about-title" title="What We Stand For" lead="Dedicated to providing exceptional care that goes beyond expectations" color="#e5477c" light="#ffb9cd" />

        <div className="mt-12 grid items-center gap-10 lg:mt-16 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14">
          <SettleIn from={-4} className="mx-auto w-full max-w-md lg:max-w-none">
            <div className="felt-piece -rotate-2 rounded-[2.2rem] p-[1.35rem]" style={{ '--felt': '#ffb9cd' } as React.CSSProperties}>
              <Stitch color="#e5477c" inset={9} radius={27} width={2.4} />
              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.4rem]">
                <Image src={charlie} alt="A dog resting its chin on a blanket, nose close to the camera" fill sizes="(max-width: 1024px) 90vw, 520px" className="object-cover" />
              </div>
            </div>
          </SettleIn>

          <div>
            <FeltPanel thread="#ffb9cd" className="p-7 sm:p-9">
              <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[#b92a5d]">Our Commitment</p>
              <p className="mt-3 text-lg leading-relaxed text-[var(--felt-ink)]">
                Our mission is to provide exceptional care for the community&apos;s pets by leveraging extensive knowledge and passion for your pets&apos; well-being. We are committed to offering pet sitting services and unique opportunities that go above and beyond, ensuring your pets receive the best possible care.
              </p>
              <blockquote className="mt-6 border-t-2 border-dashed border-[#ffb9cd] pt-6">
                <p className="text-lg italic leading-relaxed text-[var(--felt-ink)]">
                  &quot;Dedicated to providing our community&apos;s beloved pets with the care, knowledge, and attention they deserve-values instilled in me by my Pop.&quot;
                </p>
                <footer className="mt-4">
                  <cite className="font-semibold not-italic text-[var(--felt-purple)]">Kaitlyn</cite>
                  <span className="text-[var(--felt-ink-soft)]">, Founder &amp; CVT</span>
                </footer>
              </blockquote>
            </FeltPanel>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <FeltPanel felt="#dcebff" thread="#a9cbff" className="p-6">
                <FeltPatch felt="#a9cbff" thread="#4a72ea"><Shield className="h-6 w-6 text-[#2f55c8]" /></FeltPatch>
                <h3 className="mt-4 text-2xl text-[var(--felt-ink)]">Professional Care</h3>
                <p className="mt-2 leading-relaxed text-[var(--felt-ink-soft)]">Expert pet sitting services with years of veterinary experience and certified training.</p>
              </FeltPanel>
              <FeltPanel felt="#fff4d6" thread="#ffdc85" className="p-6">
                <FeltPatch felt="#ffdc85" thread="#b97a05"><Heart className="h-6 w-6 text-[#875600]" /></FeltPatch>
                <h3 className="mt-4 text-2xl text-[var(--felt-ink)]">Personal Touch</h3>
                <p className="mt-2 leading-relaxed text-[var(--felt-ink-soft)]">Individualized attention for each pet&apos;s unique needs with consistent, loving care.</p>
              </FeltPanel>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default About
