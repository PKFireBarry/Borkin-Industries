import type { Metadata } from 'next'
import { isUnsubscribeLink } from '@/lib/auth/unsubscribe'
import { UnsubscribeButton } from './unsubscribe-button'

export const metadata: Metadata = { title: 'Stop news and offers | Borkin Industries', robots: { index: false } }

// A button, not an instant change: mail scanners open every link in an email.
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ u?: string; t?: string }> }) {
  const { u, t } = await searchParams
  return (
    <div className="app-felt">
      <main className="app-page flex min-h-screen items-center justify-center px-4 py-16">
        <div className="w-full max-w-md rounded-[2rem] border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/60">
          {isUnsubscribeLink(u, t) ? (
            <UnsubscribeButton query={`?u=${encodeURIComponent(u!)}&t=${encodeURIComponent(t!)}`} />
          ) : (
            <>
              <h1 className="text-2xl font-semibold text-slate-950">This link isn&apos;t complete</h1>
              <p className="mt-3 text-slate-600">
                Open it from the email again, or write to{' '}
                <a className="underline" href="mailto:borkinindustries@gmail.com">borkinindustries@gmail.com</a> and we&apos;ll stop them for you.
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
