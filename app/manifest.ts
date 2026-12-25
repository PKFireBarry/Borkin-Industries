import type { MetadataRoute } from 'next'

// Lets people add the site to their home screen, where it opens without the browser bars.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Borkin Industries',
    short_name: 'Borkin',
    description: 'Book and manage pet care with Borkin Industries.',
    start_url: '/', // sends signed-in people on to their own dashboard
    scope: '/',
    display: 'standalone',
    background_color: '#fffdfb',
    theme_color: '#fffdfb',
    icons: [
      { src: '/app-icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/app-icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/app-icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
