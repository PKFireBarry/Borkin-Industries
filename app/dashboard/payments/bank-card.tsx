import { cn } from '@/lib/utils'

const BRANDS: Record<string, string> = {
  visa: 'from-blue-600 to-blue-800',
  mastercard: 'from-red-600 to-red-800',
  amex: 'from-blue-700 to-blue-900',
  discover: 'from-orange-500 to-orange-700',
}

function BrandMark({ brand }: { brand: string }) {
  const key = brand.toLowerCase()
  if (key === 'mastercard') {
    return (
      <span className="flex items-center" aria-label="Mastercard">
        <span className="h-6 w-6 rounded-full bg-red-500 ring-1 ring-white/40" />
        <span className="-ml-3 h-6 w-6 rounded-full bg-yellow-400/90" />
      </span>
    )
  }
  return (
    <span className={cn('text-lg font-bold uppercase tracking-wider', key === 'visa' && 'italic')}>{brand || 'Card'}</span>
  )
}

/** A saved card drawn as a bank card, at a real card's proportions. */
export function BankCard({
  brand,
  last4,
  expiry,
  name,
  isDefault,
  className,
}: {
  brand: string
  last4: string
  expiry: string
  name: string
  isDefault?: boolean
  className?: string
}) {
  return (
    <div
      data-bank-card
      className={cn(
        'relative flex aspect-[1.586/1] w-full max-w-[22rem] flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-white shadow-lg',
        BRANDS[brand.toLowerCase()] || 'from-gray-700 to-gray-900',
        className
      )}
    >
      <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-white/10" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-20 -left-10 h-44 w-44 rounded-full bg-white/5" />

      <div className="relative flex items-start justify-between gap-3">
        <span
          aria-hidden="true"
          className="grid h-8 w-11 grid-cols-3 grid-rows-3 gap-px overflow-hidden rounded-md border border-yellow-600 bg-yellow-700/50"
        >
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className="bg-gradient-to-br from-yellow-200 to-yellow-500" />
          ))}
        </span>
        <div className="flex flex-col items-end gap-1.5">
          <BrandMark brand={brand} />
          {isDefault ? (
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">Default</span>
          ) : null}
        </div>
      </div>

      <p className="relative whitespace-nowrap font-mono text-lg tracking-[0.12em] sm:text-xl">
        •••• •••• •••• {last4}
      </p>

      <div className="relative flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-white/70">Expires</p>
          <p className="font-mono text-sm">{expiry}</p>
        </div>
        <div className="min-w-0 text-right">
          <p className="text-[10px] uppercase tracking-wider text-white/70">Cardholder</p>
          <p className="truncate font-mono text-sm uppercase">{name}</p>
        </div>
      </div>
    </div>
  )
}
