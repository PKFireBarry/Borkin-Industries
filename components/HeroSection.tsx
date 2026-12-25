'use client'

import { ArrowRight, Bird, Cat, Dog, Fish, PawPrint, Rabbit, ShieldCheck, type LucideIcon } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { SignUpButton, SignedIn, SignedOut } from '@clerk/nextjs'
import logo from '../photo/logo.png'
import { Button } from '@/components/ui/button'
import { Cloud, FeltSun, Hill, YarnFlower } from '@/components/felt/hills'
import { FeltPatch } from '@/components/felt/stitch'

type Bubble = { icon: LucideIcon; felt: string; thread: string; ink: string; size: string; at: string; rise: number; dur: number; wait: number }

// The live site's floating bubbles in felt: same animals, same pace. They rise from behind
// the hills and fade out, in the space beside the text and never over it.
const bubbles: Bubble[] = [
  { icon: Dog, felt: '#a9cbff', thread: '#4a72ea', ink: '#2f55c8', size: 'h-20 w-20', at: 'left-[8%] bottom-[28%] hidden lg:block', rise: -450, dur: 6.4, wait: 0 },
  { icon: Cat, felt: '#ffb9cd', thread: '#e5477c', ink: '#b92a5d', size: 'h-16 w-16', at: 'left-[3%] bottom-[34%] hidden lg:block', rise: -420, dur: 6, wait: -4 },
  { icon: Fish, felt: '#a5dfb8', thread: '#2b8d57', ink: '#1d6d41', size: 'h-12 w-12', at: 'left-[14.5%] bottom-[24%] hidden lg:block', rise: -430, dur: 6.8, wait: -2.1 },
  { icon: Cat, felt: '#ffdc85', thread: '#b97a05', ink: '#875600', size: 'h-14 w-14', at: 'left-[5.5%] bottom-[20%] hidden lg:block', rise: -380, dur: 7.2, wait: -5.6 },
  { icon: Bird, felt: '#cdb9fb', thread: '#7a4be0', ink: '#5b31bd', size: 'h-20 w-20', at: 'right-[8%] bottom-[28%] hidden lg:block', rise: -400, dur: 6, wait: -1.2 },
  { icon: Rabbit, felt: '#ffdc85', thread: '#b97a05', ink: '#875600', size: 'h-16 w-16', at: 'right-[3%] bottom-[22%] hidden lg:block', rise: -430, dur: 6.6, wait: -3.4 },
  { icon: PawPrint, felt: '#a9cbff', thread: '#4a72ea', ink: '#2f55c8', size: 'h-12 w-12', at: 'right-[15%] bottom-[25%] hidden lg:block', rise: -420, dur: 7, wait: -5 },
  { icon: Dog, felt: '#cdb9fb', thread: '#7a4be0', ink: '#5b31bd', size: 'h-12 w-12', at: 'right-[11.5%] bottom-[18%] hidden lg:block', rise: -360, dur: 6.2, wait: -2.6 },
]

// Phones and tablets have no space beside the text, so there they float between the hills and the buttons.
const phoneBubbles: Bubble[] = [
  { icon: Dog, felt: '#a9cbff', thread: '#4a72ea', ink: '#2f55c8', size: 'h-14 w-14', at: 'left-[6%] top-[6.5rem]', rise: -104, dur: 4.6, wait: 0 },
  { icon: Cat, felt: '#ffb9cd', thread: '#e5477c', ink: '#b92a5d', size: 'h-12 w-12', at: 'left-[25%] top-[7rem]', rise: -112, dur: 5.2, wait: -2.4 },
  { icon: Fish, felt: '#a5dfb8', thread: '#2b8d57', ink: '#1d6d41', size: 'h-10 w-10', at: 'left-[45%] top-[6.5rem]', rise: -100, dur: 5, wait: -3.8 },
  { icon: Rabbit, felt: '#ffdc85', thread: '#b97a05', ink: '#875600', size: 'h-12 w-12', at: 'right-[24%] top-[6.5rem]', rise: -104, dur: 4.8, wait: -1 },
  { icon: Bird, felt: '#cdb9fb', thread: '#7a4be0', ink: '#5b31bd', size: 'h-14 w-14', at: 'right-[6%] top-[6.5rem]', rise: -104, dur: 5.4, wait: -3.2 },
]

function FeltBubble({ icon: Icon, felt, thread, ink, size, at, rise, dur, wait }: Bubble) {
  return (
    <div className={`absolute ${at}`} data-bubble>
      <div className="felt-rise" style={{ '--rise': `${rise}px`, '--dur': `${dur}s`, '--wait': `${wait}s` } as React.CSSProperties}>
        <FeltPatch felt={felt} thread={thread} className={size}>
          <Icon className="h-1/2 w-1/2" style={{ color: ink }} />
        </FeltPatch>
      </div>
    </div>
  )
}

export default function HeroSection() {
  return (
    <section
      id="hero"
      className="relative isolate flex min-h-[100svh] w-full flex-col overflow-hidden bg-[linear-gradient(180deg,#cfe3ff_0%,#e4e6ff_44%,#f7e6f7_78%,#ffe9ef_100%)]"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <FeltSun className="absolute right-[4%] top-[5.75rem] hidden h-28 w-28 md:block xl:h-40 xl:w-40" />
        <div className="felt-sway absolute left-[4%] top-0 hidden md:block xl:left-[7%]">
          <span className="mx-auto block h-28 w-px bg-[#8f9fce] xl:h-40" />
          <Cloud className="-mt-3 w-28 xl:w-48" />
        </div>
        <div className="felt-sway absolute right-[21%] top-0 hidden xl:block" style={{ animationDelay: '-3.4s' }}>
          <span className="mx-auto block h-24 w-px bg-[#8f9fce]" />
          <Cloud className="-mt-2 w-28" />
        </div>
        {bubbles.map((bubble, i) => <FeltBubble key={i} {...bubble} />)}
      </div>

      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 pb-4 pt-24 text-center sm:pt-28">
        <div className="flex items-center justify-center gap-6 lg:gap-8">
          <div className="relative hidden h-36 w-36 shrink-0 md:block lg:h-44 lg:w-44">
            <Image src={logo} alt="Borkin Industries logo" fill sizes="176px" className="object-contain drop-shadow-[0_12px_14px_rgba(43,33,89,0.28)]" priority />
          </div>
          <h1 className="text-[clamp(3.5rem,9vw,6.75rem)] leading-[0.9] text-[var(--felt-ink)] md:text-left">
            <span className="block">Borkin</span>
            <span className="block bg-gradient-to-r from-[#3f5fe6] via-[#6b3fe0] to-[#c0379e] bg-clip-text pb-1 text-transparent">Industries</span>
          </h1>
        </div>

        <p className="mt-6 max-w-3xl text-balance text-xl font-semibold leading-snug text-[var(--felt-ink)] sm:text-2xl">
          Vet tech-led care that keeps your pets calm, loved, and safe at home.
        </p>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-[var(--felt-ink-soft)] sm:text-lg">
          From routine check-ins to personalized support, your furry family gets consistent attention with clear updates and compassionate handling.
        </p>

        <div className="mt-7 flex w-full flex-col justify-center gap-4 sm:w-auto sm:flex-row">
          <SignedOut>
            <SignUpButton mode="modal">
              <Button variant="feltPrimary" size="felt" className="w-full sm:w-auto" rightIcon={<ArrowRight className="h-5 w-5" />}>
                Get Started
              </Button>
            </SignUpButton>
          </SignedOut>
          <SignedIn>
            <Button asChild variant="feltPrimary" size="felt" className="w-full sm:w-auto" rightIcon={<ArrowRight className="h-5 w-5" />}>
              <Link href="/dashboard">Go to Dashboard</Link>
            </Button>
          </SignedIn>
          <Button asChild variant="feltSoft" size="felt" className="w-full sm:w-auto">
            <a href="#about">
              Learn More
              <span aria-hidden>↓</span>
            </a>
          </Button>
        </div>

        <p className="mt-5 inline-flex items-center gap-2 text-base font-semibold text-[var(--felt-ink)]">
          <ShieldCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-[#1d6d41]" />
          Insured by Pet Care Insurance
        </p>
      </div>

      {/* The landscape: felt hills and yarn flowers, no pet photos on the first screen. */}
      <div className="relative h-[17.5rem] w-full shrink-0 sm:h-[20rem] lg:h-[24.44vw]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 lg:hidden">
          {phoneBubbles.map((bubble, i) => <FeltBubble key={i} {...bubble} />)}
        </div>
        <Hill layer="back" className="top-[4.5rem] lg:top-[4.44vw]" />
        <Hill layer="mid" className="top-[7rem] lg:top-[8.33vw]" />
        <Hill layer="front" className="top-[11rem] lg:top-[13.33vw]" />
        <YarnFlower petal="#ffb9cd" className="absolute left-1/2 top-[11.5rem] w-7 -translate-x-[8.5rem] sm:-translate-x-[24rem] lg:top-[12.22vw] lg:w-[3vw] lg:-translate-x-[44.44vw]" />
        <YarnFlower petal="#cdb9fb" className="absolute left-1/2 top-[12.5rem] w-6 translate-x-[4.5rem] sm:translate-x-[20rem] lg:top-[14.44vw] lg:w-[2.8vw] lg:translate-x-[37.78vw]" />
        <YarnFlower petal="#fffdfb" className="absolute left-1/2 top-[10rem] hidden w-[2.5vw] lg:block lg:-translate-x-[13.33vw] lg:top-[12.78vw]" />
      </div>
    </section>
  )
}
