import { Fragment } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { FeltSeam } from '@/components/felt/seam'

export default function Footer() {
  const copyrightYear = 2026

  const quickLinks = [
    { href: '/#about', label: 'About Us' },
    { href: '/#services', label: 'Services' },
    { href: '/#team', label: 'Meet the Team' },
    { href: '/#contact', label: 'Contact' },
    { href: '/terms', label: 'Terms' },
  ]

  const legalMeta = [
    "BORKIN' INDUSTRIES LLC",
    'Doc No. L25000328390',
    'Insured by Pet Care Insurance',
  ]

  return (
    <footer className="relative isolate w-full overflow-hidden bg-[#2a2060] text-[#fffdfb]">
      <FeltSeam from="#e3e9ff" thread="#7a4be0" edge="#12093a" />
      <div className="mx-auto w-full max-w-[76rem] px-5 pb-8 pt-20 sm:px-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <Link href="/" className="felt-focus inline-flex items-center gap-4 rounded-2xl">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
              <Image
                src="/logo.png"
                alt="Borkin Industries logo"
                fill
                className="object-contain"
                sizes="48px"
              />
            </div>
            <div>
              <p data-home-display="true" className="text-2xl leading-none">Borkin Industries</p>
              <p className="mt-1 text-sm text-[#cdb9fb]">Pet Care Services</p>
            </div>
          </Link>

          <nav aria-label="Quick links" className="grid grid-cols-2 gap-x-6 gap-y-1 sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-2">
            {quickLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="felt-focus inline-flex min-h-11 items-center font-medium text-[#e6defd] underline-offset-4 decoration-2 hover:text-[#ffdc85] hover:underline"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t-2 border-dashed border-[#5d4fa8] pt-6 text-center text-sm text-[#b7acdf] sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <p>© {copyrightYear} Borkin Industries. All rights reserved.</p>
          <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:justify-end">
            {legalMeta.map((item, index) => (
              <Fragment key={item}>
                {index > 0 && <span aria-hidden="true">•</span>}
                <span>{item}</span>
              </Fragment>
            ))}
          </p>
        </div>
      </div>
    </footer>
  )
}
