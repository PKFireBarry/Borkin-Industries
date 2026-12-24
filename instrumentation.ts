// Preview demo only (NEXT_PUBLIC_DEMO is set by next.config.ts): the fakes need
// no secrets, so the real ones are dropped before any request is handled.
export function register() {
  if (process.env.NEXT_PUBLIC_DEMO !== '1') return
  for (const name of ['CLERK_SECRET_KEY', 'SMTP_PASS', 'SMTP_USER', 'GOOGLE_APP_PASSWORD', 'CRON_SECRET', 'AUTO_RELEASE_FROM']) {
    delete process.env[name]
  }
  process.env.STRIPE_SECRET_KEY = 'sk_test_demo_not_a_key'
  process.env.FIREBASE_SERVICE_ACCOUNT_KEY = '{}'
}
