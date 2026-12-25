'use client'
import type { ReactNode } from 'react'

export const Elements = ({ children }: { children: ReactNode; stripe?: unknown; options?: unknown }) => <>{children}</>
export const PaymentElement = () => (
  <p className="rounded-xl border p-3 text-sm text-slate-600">Demo: no card is entered or charged.</p>
)
export const useStripe = () => ({
  confirmPayment: async (_options: unknown) => ({ error: undefined, paymentIntent: { status: 'requires_capture' } }),
})
export const useElements = () => ({ submit: async () => ({}) })
