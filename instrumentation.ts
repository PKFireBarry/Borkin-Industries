// Preview demo only (NEXT_PUBLIC_DEMO is set by next.config.ts): the fakes need
// no secrets, so the real ones are dropped before any request is handled.
export function register() {
  if (process.env.NEXT_PUBLIC_DEMO !== '1') return
  for (const name of ['CLERK_SECRET_KEY', 'SMTP_PASS', 'SMTP_USER', 'GOOGLE_APP_PASSWORD', 'CRON_SECRET', 'AUTO_RELEASE_FROM', 'COMPLETION_TOKEN_SECRET', 'BLOB_READ_WRITE_TOKEN']) {
    delete process.env[name]
  }
  process.env.STRIPE_SECRET_KEY = 'sk_test_demo_not_a_key'
  process.env.FIREBASE_SERVICE_ACCOUNT_KEY = '{}'
  // Removing an account also calls the sign-in service directly. The demo answers
  // itself, so that call never leaves the server.
  const send = globalThis.fetch
  globalThis.fetch = (input, init) => {
    const address = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (/^https:\/\/api\.clerk\.(com|dev)\//.test(address)) {
      return Promise.resolve(new Response(address.includes('email_address=') ? '[]' : '{}', { headers: { 'content-type': 'application/json' } }))
    }
    return send(input, init)
  }
}
