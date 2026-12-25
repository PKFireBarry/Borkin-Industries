'use client'
// Demo builds only (see pageExtensions in next.config.ts): stands in for the
// card and payout pages that the payment company hosts.
import { useEffect, useState } from 'react'
import { allDocs, putDoc } from '@/demo/store'

export default function DemoStripePage() {
  const [query, setQuery] = useState<URLSearchParams | null>(null)
  useEffect(() => setQuery(new URLSearchParams(window.location.search)), [])
  if (!query) return null

  const customer = query.get('customer')
  const account = query.get('account')
  const back = query.get('back') ?? '/'
  const safeBack = /^\/(?!\/)[\w\-/]*$/.test(back.split('?')[0]) ? back : '/'

  const save = async () => {
    if (customer) {
      await putDoc('demo_stripe/cards/pm_demo_card', {
        id: 'pm_demo_card', customer, card: { brand: 'visa', last4: '4242', exp_month: 12, exp_year: 2030 },
      })
    } else if (account) {
      const path = `demo_stripe/accounts/${account}`
      await putDoc(path, {
        ...(await allDocs()).get(path), details_submitted: true, payouts_enabled: true, charges_enabled: true,
        external_accounts: { data: [{ object: 'bank_account', bank_name: 'Demo Bank', last4: '6789' }] },
        requirements: { currently_due: [], eventually_due: [], pending_verification: [] },
      })
    }
    window.location.assign(safeBack)
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-sm rounded-2xl border bg-white p-6 shadow">
        <p className="text-xs font-semibold uppercase text-slate-500">Demo stand-in for Stripe</p>
        <h1 className="mt-1 text-xl font-bold">{customer ? 'Add a card' : 'Set up payouts'}</h1>
        <p className="mt-2 text-sm text-slate-600">
          On the real site this page belongs to Stripe. Here nothing is typed in and no money moves.
        </p>
        <button type="button" onClick={save} className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white">
          {customer ? 'Save a made-up test card' : 'Finish with a made-up bank account'}
        </button>
        <a href={safeBack} className="mt-3 block text-center text-sm text-slate-500 underline">Go back</a>
      </div>
    </main>
  )
}
