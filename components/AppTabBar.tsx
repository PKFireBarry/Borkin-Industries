'use client'

import Link from 'next/link'
import { SignedIn, SignedOut, SignUpButton } from '@clerk/nextjs'
import { Heart, Home, LayoutGrid, MessageCircle, PawPrint } from 'lucide-react'

const tabs = [
  { href: '/#hero', label: 'Home', Icon: Home },
  { href: '/#services', label: 'Services', Icon: LayoutGrid },
  { href: '/#about', label: 'About', Icon: Heart },
  { href: '/#contact', label: 'Contact', Icon: MessageCircle },
]

const bookClasses =
  '-mt-7 flex h-16 w-16 flex-col items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-white shadow-[0_12px_24px_-8px_rgba(109,40,217,0.7)] transition-transform active:scale-95'

function Tab({ href, label, Icon }: (typeof tabs)[number]) {
  return (
    <Link href={href} className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-bold text-slate-600">
      <Icon className="h-5 w-5" aria-hidden="true" />
      {label}
    </Link>
  )
}

/** The bottom bar a phone app has. Booking opens up once an account is set up. */
export default function AppTabBar() {
  const book = (
    <>
      <PawPrint className="h-6 w-6" aria-hidden="true" />
      <span className="text-[10px] font-bold">Join</span>
    </>
  )
  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-3 bottom-3 z-30 flex items-center rounded-3xl border border-white/90 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_40px_-16px_rgba(79,70,229,0.5)] backdrop-blur-xl lg:hidden"
    >
      {tabs.slice(0, 2).map((tab) => (
        <Tab key={tab.label} {...tab} />
      ))}
      <SignedOut>
        <SignUpButton mode="modal">
          <button type="button" className={bookClasses}>
            {book}
          </button>
        </SignUpButton>
      </SignedOut>
      <SignedIn>
        <Link href="/dashboard" className={bookClasses}>
          {book}
        </Link>
      </SignedIn>
      {tabs.slice(2).map((tab) => (
        <Tab key={tab.label} {...tab} />
      ))}
    </nav>
  )
}
