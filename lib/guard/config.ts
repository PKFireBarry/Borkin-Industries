// Limits and crawler rules for the public site. Counts are per IP address.

// AI training crawlers: refused on every page and told to stay away in robots.txt.
export const AI_TRAINING_CRAWLERS = [
  'GPTBot', // OpenAI
  'ClaudeBot', // Anthropic
  'meta-externalagent', // Meta
  'Amazonbot', // Amazon
  'CCBot', // Common Crawl
  'Bytespider', // ByteDance
]

const MINUTE = 60_000

// The first matching prefix wins. Signed-in pages call several of these on
// each load, so only the contact form is tight.
export const API_LIMITS = [
  { prefix: '/api/contact', limits: [{ windowMs: 10 * MINUTE, max: 5 }, { windowMs: 60 * MINUTE, max: 10 }] },
  { prefix: '/api/coupons/validate', limits: [{ windowMs: MINUTE, max: 10 }] },
  { prefix: '/api/notifications/', limits: [{ windowMs: MINUTE, max: 30 }] },
  { prefix: '/api/stripe/', limits: [{ windowMs: MINUTE, max: 60 }] },
  { prefix: '/api/files/upload', limits: [{ windowMs: MINUTE, max: 20 }] },
  { prefix: '/api/files/', limits: [{ windowMs: MINUTE, max: 600 }] }, // a list of people loads many photos
  { prefix: '/api/', limits: [{ windowMs: MINUTE, max: 120 }] },
]

// Never limited: the daily payment job calls this itself and checks its own secret.
export const EXEMPT_PREFIXES = ['/api/cron/']
