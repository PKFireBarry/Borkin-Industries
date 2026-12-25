import type { MetadataRoute } from 'next'
import { AI_TRAINING_CRAWLERS } from '@/lib/guard/config'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/dashboard', '/admin', '/select-role', '/booking-completion', '/not-authorized'],
      },
      ...AI_TRAINING_CRAWLERS.map(userAgent => ({ userAgent, disallow: '/' })),
    ],
    sitemap: 'https://borkinindustries.com/sitemap.xml',
  }
}
