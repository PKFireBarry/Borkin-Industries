import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: 'https://borkinindustries.com/', changeFrequency: 'monthly', priority: 1 },
    { url: 'https://borkinindustries.com/terms', changeFrequency: 'yearly', priority: 0.3 },
  ]
}
