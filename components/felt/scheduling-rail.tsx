'use client'

import { AlertCircle, Calendar, CircleX } from 'lucide-react'
import { CardRail } from '@/components/home/card-rail'
import { FeltPanel, FeltPatch } from '@/components/felt/stitch'

const items = [
  { icon: AlertCircle, title: 'Last-minute Requests', description: 'Kaitlyn is available for unexpected needs, if notified within the first 24 hours.', felt: '#fff4d6', mid: '#ffdc85', thread: '#b97a05', ink: '#875600' },
  { icon: Calendar, title: 'Schedule Changes', description: 'Easily extend your service if your plans change.', felt: '#efe8ff', mid: '#cdb9fb', thread: '#7a4be0', ink: '#5b31bd' },
  { icon: CircleX, title: 'Flexible Cancellations', description: 'Our cancellation policies are designed with you in mind.', felt: '#ffecf2', mid: '#ffb9cd', thread: '#e5477c', ink: '#b92a5d' },
]

export function SchedulingRail() {
  return (
    <CardRail
      items={items}
      getKey={(item) => item.title}
      ariaLabel="Scheduling options"
      railUntil="md"
      gridClassName="md:grid-cols-3 lg:grid-cols-1"
      slideClassName="w-[78vw] max-w-[20rem]"
      bleed
      className="mt-8 min-w-0 lg:self-start"
      renderItem={({ icon: Icon, ...item }) => (
        <FeltPanel felt={item.felt} thread={item.mid} className="flex h-[15rem] w-full flex-col items-center p-7 text-center md:h-[19rem] lg:h-auto lg:flex-row lg:gap-6 lg:text-left">
          <FeltPatch felt={item.mid} thread={item.thread}><Icon className="h-6 w-6" style={{ color: item.ink }} /></FeltPatch>
          <div>
            <h4 data-home-display="true" className="mt-4 text-2xl text-[var(--felt-ink)] lg:mt-0">{item.title}</h4>
            <p className="mt-2 leading-relaxed text-[var(--felt-ink-soft)] lg:mt-1">{item.description}</p>
          </div>
        </FeltPanel>
      )}
    />
  )
}
