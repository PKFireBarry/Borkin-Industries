'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type CardRailProps<T> = {
  items: T[]
  renderItem: (item: T, index: number) => ReactNode
  getKey: (item: T, index: number) => string
  ariaLabel: string
  gridClassName: string
  slideClassName?: string
  gapClassName?: string
  bleed?: boolean
  className?: string
  railUntil?: 'md' | 'lg'
}

const gridSwitch = {
  md: 'md:grid md:snap-none md:overflow-visible md:pb-0',
  lg: 'lg:grid lg:snap-none lg:overflow-visible lg:pb-0',
} as const

const slideSwitch = {
  md: 'md:w-auto md:max-w-none md:shrink md:snap-align-none',
  lg: 'lg:w-auto lg:max-w-none lg:shrink lg:snap-align-none',
} as const

const bleedCancel = {
  md: 'md:mx-0 md:px-0',
  lg: 'lg:mx-0 lg:px-0',
} as const

const controlsHidden = {
  md: 'md:hidden',
  lg: 'lg:hidden',
} as const

const defaultGap = {
  md: 'gap-4 md:gap-6',
  lg: 'gap-4 lg:gap-6',
} as const

export function CardRail<T>({
  items,
  renderItem,
  getKey,
  ariaLabel,
  gridClassName,
  slideClassName = 'w-[82vw] max-w-[22rem] sm:w-[22rem]',
  gapClassName,
  bleed = false,
  className,
  railUntil = 'lg',
}: CardRailProps<T>) {
  const shouldReduceMotion = useReducedMotion()
  const railRef = useRef<HTMLUListElement>(null)
  const [canScrollPrev, setCanScrollPrev] = useState(false)
  const [canScrollNext, setCanScrollNext] = useState(false)

  const gap = gapClassName ?? defaultGap[railUntil]

  const scrollRail = (direction: 1 | -1) => {
    const rail = railRef.current
    if (!rail) return
    const firstCard = rail.firstElementChild as HTMLElement | null
    const step = (firstCard?.offsetWidth ?? rail.clientWidth) + 16
    rail.scrollBy({ left: direction * step, behavior: shouldReduceMotion ? 'auto' : 'smooth' })
  }

  useEffect(() => {
    const rail = railRef.current
    if (!rail) return

    const update = () => {
      setCanScrollPrev(rail.scrollLeft > 1)
      setCanScrollNext(rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 1)
    }

    update()
    rail.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)

    return () => {
      rail.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [items.length])

  const hasNudgedRef = useRef(false)

  useEffect(() => {
    if (shouldReduceMotion) return
    const rail = railRef.current
    if (!rail) return
    if (hasNudgedRef.current) return

    let timeoutId: ReturnType<typeof setTimeout> | undefined

    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0]
      if (!entry || !entry.isIntersecting) return

      const isSwipeable = rail.scrollWidth > rail.clientWidth + 1
      const atStart = rail.scrollLeft <= 1

      if (isSwipeable && atStart) {
        timeoutId = setTimeout(() => {
          if (rail.scrollLeft <= 1) {
            rail.setAttribute('data-rail-nudge', 'true')
          }
        }, 400)
      }

      hasNudgedRef.current = true
      observer.disconnect()
    })

    observer.observe(rail)

    return () => {
      if (timeoutId) clearTimeout(timeoutId)
      observer.disconnect()
    }
  }, [shouldReduceMotion])

  return (
    <div className={className}>
      <ul
        ref={railRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={ariaLabel}
        tabIndex={0}
        className={`felt-focus scrollbar-hide flex snap-x snap-mandatory overflow-x-auto pb-8 pt-1 ${gap} ${shouldReduceMotion ? '' : 'scroll-smooth'} ${gridSwitch[railUntil]} ${bleed ? `-mx-[var(--home-gutter)] px-[var(--home-gutter)] ${bleedCancel[railUntil]}` : ''} ${gridClassName}`}
      >
        {items.map((item, i) => (
          <li
            key={getKey(item, i)}
            role="group"
            aria-roledescription="slide"
            className={`flex shrink-0 snap-center ${slideClassName} ${slideSwitch[railUntil]}`}
          >
            {renderItem(item, i)}
          </li>
        ))}
      </ul>
      <div className={`mt-1 flex justify-center gap-3 ${controlsHidden[railUntil]}`}>
        <button
          type="button"
          aria-label={`Previous ${ariaLabel.toLowerCase()}`}
          onClick={() => scrollRail(-1)}
          disabled={!canScrollPrev}
          aria-disabled={!canScrollPrev}
          className="felt-button felt-focus inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#fffdfb] text-[#2b2159] after:rounded-full [--press:#cfc4ef] [--thread:#cdb9fb] disabled:pointer-events-none disabled:opacity-45"
        >
          <ChevronLeft aria-hidden="true" className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label={`Next ${ariaLabel.toLowerCase()}`}
          onClick={() => scrollRail(1)}
          disabled={!canScrollNext}
          aria-disabled={!canScrollNext}
          className="felt-button felt-focus inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#fffdfb] text-[#2b2159] after:rounded-full [--press:#cfc4ef] [--thread:#cdb9fb] disabled:pointer-events-none disabled:opacity-45"
        >
          <ChevronRight aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>
    </div>
  )
}
