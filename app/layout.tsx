import type { Metadata, Viewport } from 'next'
import { ClerkProvider } from '@clerk/nextjs'
import { Bubblegum_Sans, Fredoka, Geist, Geist_Mono, Permanent_Marker } from 'next/font/google'
import './globals.css'
import { CatchInstallOffer } from '@/components/add-to-home-screen'
import { BanCheck } from '@/components/ban-check'
import { FirebaseSessionProvider } from '@/components/firebase-session'
import { Toaster } from "@/components/ui/sonner"
import { PostHogPageView } from '@/components/posthog-pageview'
import { PostHogIdentify } from '@/components/posthog-identify'
import { Analytics } from '@vercel/analytics/next'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

const permanentMarker = Permanent_Marker({
  variable: '--font-home-accent',
  subsets: ['latin'],
  weight: ['400'],
})

const bubblegumSans = Bubblegum_Sans({
  variable: '--font-home-display',
  subsets: ['latin'],
  weight: ['400'],
})

const fredoka = Fredoka({
  variable: '--font-home-body',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
})

const siteTitle = 'Borkin Industries - Professional Pet Care Services'
const siteDescription =
  'At-home pet care led by a certified vet tech: drop-ins, dog walks, overnight stays, boarding and more. Book with Borkin Industries online.'

export const metadata: Metadata = {
  metadataBase: new URL('https://borkinindustries.com'),
  title: siteTitle,
  description: siteDescription,
  openGraph: {
    type: 'website',
    siteName: 'Borkin Industries',
    title: siteTitle,
    description: siteDescription,
    images: ['/logo.png'],
  },
  twitter: { card: 'summary', title: siteTitle, description: siteDescription, images: ['/logo.png'] },
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/app-icons/apple-touch-icon.png',
  },
  appleWebApp: { capable: true, title: 'Borkin', statusBarStyle: 'default' },
}

export const viewport: Viewport = { themeColor: '#fffdfb' }

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body className={`${geistSans.variable} ${geistMono.variable} ${permanentMarker.variable} ${fredoka.variable} ${bubblegumSans.variable} antialiased`}>
          <PostHogPageView />
          <PostHogIdentify />
          <CatchInstallOffer />
          <FirebaseSessionProvider>
            <BanCheck />
            {children}
          </FirebaseSessionProvider>
          <Toaster />
          <Analytics />
        </body>
      </html>
    </ClerkProvider>
  )
}
