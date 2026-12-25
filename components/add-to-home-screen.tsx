'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { Smartphone } from 'lucide-react'
import { cn } from '@/lib/utils'

interface InstallPrompt extends Event {
  prompt: () => Promise<void>
}

type Way = 'ask' | 'iphone' | null

// Android offers the install once, soon after the page loads, so it is caught at
// the top of the app and kept until someone opens a menu.
let offer: InstallPrompt | null = null
const listeners = new Set<() => void>()
const setOffer = (next: InstallPrompt | null) => {
  offer = next
  listeners.forEach((listener) => listener())
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function currentWay(): Way {
  if (window.matchMedia('(display-mode: standalone)').matches) return null
  if (offer) return 'ask'
  const agent = navigator.userAgent
  const isApple = /iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)
  return isApple ? 'iphone' : null
}

/** Renders nothing. Goes in the root layout. */
export function CatchInstallOffer() {
  useEffect(() => {
    const keep = (event: Event) => {
      event.preventDefault()
      setOffer(event as InstallPrompt)
    }
    const done = () => setOffer(null)
    window.addEventListener('beforeinstallprompt', keep)
    window.addEventListener('appinstalled', done)
    return () => {
      window.removeEventListener('beforeinstallprompt', keep)
      window.removeEventListener('appinstalled', done)
    }
  }, [])
  return null
}

/** Shows only where the site can be added and has not been already. */
export function AddToHomeScreen({ className }: { className?: string }) {
  const way = useSyncExternalStore(subscribe, currentWay, () => null)
  const [showSteps, setShowSteps] = useState(false)
  if (!way) return null

  const add = async () => {
    if (way === 'iphone') return setShowSteps((open) => !open)
    const saved = offer
    if (!saved) return
    // The browser lets each offer be used once.
    setOffer(null)
    await saved.prompt()
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={add}
        aria-expanded={way === 'iphone' ? showSteps : undefined}
        className={cn(
          'flex min-h-12 w-full items-center justify-center gap-3 rounded-[1rem] border-2 border-dashed border-[#a48bea]',
          'bg-[#efe8ff] px-4 py-3 text-sm font-semibold text-[#4b2ba3] transition-colors hover:bg-[#e4d9ff]'
        )}
      >
        <Smartphone className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
        Add to home screen
      </button>
      {showSteps ? (
        <ol className="mt-3 list-decimal space-y-1.5 rounded-[1rem] bg-white py-3 pl-9 pr-4 text-sm text-slate-700">
          <li>Tap the Share button in your browser.</li>
          <li>
            Choose <strong>Add to Home Screen</strong>.
          </li>
          <li>
            Tap <strong>Add</strong>.
          </li>
        </ol>
      ) : null}
    </div>
  )
}
