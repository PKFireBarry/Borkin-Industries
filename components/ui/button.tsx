import * as React from 'react'
import { Slot, Slottable } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90',
        secondary: 'bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80',
        outline: 'border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        destructive: 'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90',
        petCta:
          'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20 hover:from-blue-700 hover:to-indigo-700 hover:shadow-xl hover:shadow-blue-500/25',
        petPrimary:
          'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-xl shadow-indigo-500/20 hover:from-indigo-700 hover:to-purple-700 hover:shadow-2xl hover:shadow-indigo-500/30',
        petSoft:
          'border-2 border-slate-200 bg-white/80 text-slate-700 backdrop-blur-sm shadow-lg hover:border-slate-300 hover:bg-white hover:shadow-xl',
        borkinPrimary:
          'rounded-home-compact border-2 border-borkin-ink bg-borkin-ink font-bold text-borkin-paper shadow-home-offset-sm home-interactive-lift home-focus-ring hover:bg-borkin-ink disabled:shadow-none',
        borkinSecondary:
          'rounded-home-compact border-2 border-borkin-ink bg-borkin-white font-bold text-borkin-ink shadow-home-offset-sm home-interactive-lift home-focus-ring hover:bg-borkin-paper disabled:shadow-none',
        borkinAccent:
          'rounded-home-compact border-2 border-borkin-ink bg-borkin-sun font-bold text-borkin-ink shadow-home-offset-sm home-interactive-lift home-focus-ring hover:bg-borkin-sun disabled:shadow-none',
        feltPrimary:
          'felt-button felt-focus bg-gradient-to-r from-[#5650ec] to-[#9440e4] text-white [--press:#4527a5] [--thread:rgba(255,255,255,0.55)]',
        feltSoft:
          'felt-button felt-focus bg-[#fffdfb] text-[#2b2159] [--press:#cfc4ef] [--thread:#cdb9fb]',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 rounded-md px-3',
        lg: 'h-11 rounded-md px-8',
        icon: 'h-10 w-10',
        pill: 'h-10 rounded-full px-5',
        pillSm: 'h-8 rounded-full px-3 text-sm',
        hero: 'h-14 min-w-[200px] rounded-2xl px-8 text-lg font-semibold',
        borkin: 'min-h-11 px-6 py-3 text-base',
        felt: 'min-h-14 rounded-[1.125rem] px-8 text-lg',
        feltSm: 'min-h-11 rounded-[1.125rem] px-5 text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
  loadingText?: string
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      loading = false,
      loadingText,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : 'button'

    return (
      <Comp
        data-variant={variant ?? 'default'}
        data-size={size ?? 'default'}
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={asChild ? undefined : disabled || loading}
        aria-disabled={asChild && (disabled || loading) ? true : undefined}
        {...props}
      >
        {loading ? (
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        ) : (
          leftIcon
        )}
        <Slottable>{loading ? loadingText || children : children}</Slottable>
        {!loading && rightIcon}
      </Comp>
    )
  }
)
Button.displayName = 'Button'

export { Button }
