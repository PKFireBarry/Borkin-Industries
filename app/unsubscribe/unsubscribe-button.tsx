'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'

export function UnsubscribeButton({ query }: { query: string }) {
  const [state, setState] = useState<'ask' | 'busy' | 'done' | 'failed'>('ask')

  async function stop() {
    setState('busy')
    const response = await fetch(`/api/email/unsubscribe${query}`, { method: 'POST' }).catch(() => null)
    setState(response?.ok ? 'done' : 'failed')
  }

  if (state === 'done') {
    return (
      <div role="status">
        <h1 className="text-2xl font-semibold text-slate-950">You won&apos;t get news and offers</h1>
        <p className="mt-3 text-slate-600">Emails about your own bookings still come. You can turn offers back on in your profile.</p>
      </div>
    )
  }
  return (
    <>
      <h1 className="text-2xl font-semibold text-slate-950">Stop news and offers?</h1>
      <p className="mt-3 text-slate-600">You&apos;ll still get emails about your own bookings.</p>
      <Button size="pill" className="mt-6 w-full" onClick={stop} disabled={state === 'busy'}>
        {state === 'busy' ? 'Stopping...' : 'Stop them'}
      </Button>
      <p role="alert" className="mt-3 text-sm text-red-700 empty:hidden">{state === 'failed' ? 'That didn\'t work. Please try again.' : ''}</p>
    </>
  )
}
