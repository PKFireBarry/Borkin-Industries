'use client'
// Stand-in for @clerk/nextjs. "Signing in" just picks a made-up person.
import {
  Children, cloneElement, createContext, isValidElement, useContext, useEffect, useMemo, useState,
  type ReactElement, type ReactNode,
} from 'react'
import { usePathname } from 'next/navigation'
import { DemoBar } from '../demo-bar'
import { HOME, userFor, type Persona, type Who } from '../persona'
import { getPersona, setPersona } from '../store'

const DemoContext = createContext<Persona | null>(null)

export async function become(who: Who, to?: string) {
  await setPersona({ ...(await getPersona()), who })
  // A full load, so nothing remembered about the previous person survives.
  window.location.assign(to ?? HOME[who])
}

export function ClerkProvider({ children }: { children: ReactNode }) {
  const [persona, setState] = useState<Persona | null>(null)
  const pathname = usePathname()
  useEffect(() => {
    getPersona().then((next) => setState((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next)))
  }, [pathname])
  return (
    <DemoContext.Provider value={persona}>
      {children}
      {persona ? <DemoBar persona={persona} /> : null}
    </DemoContext.Provider>
  )
}

export function useUser() {
  const persona = useContext(DemoContext)
  const user = useMemo(() => (persona ? userFor(persona) : null), [persona])
  return { isLoaded: persona !== null, isSignedIn: persona ? !!user : undefined, user }
}

const signOut = () => become('visitor')

export function useAuth() {
  const { isLoaded, user } = useUser()
  return { isLoaded, isSignedIn: isLoaded ? !!user : undefined, userId: user?.id ?? null, signOut, getToken: async () => null }
}

export const useClerk = () => ({ signOut, openSignIn: () => window.location.assign('/sign-in') })

export function SignedIn({ children }: { children: ReactNode }) {
  return useUser().user ? <>{children}</> : null
}
export function SignedOut({ children }: { children: ReactNode }) {
  const { isLoaded, user } = useUser()
  return isLoaded && !user ? <>{children}</> : null
}

function Clickable({ children, onClick, label }: { children?: ReactNode; onClick: () => void; label: string }) {
  if (isValidElement(children)) return cloneElement(Children.only(children) as ReactElement<{ onClick?: () => void }>, { onClick })
  return <button type="button" onClick={onClick}>{children ?? label}</button>
}
export const SignUpButton = (props: { children?: ReactNode; mode?: string }) => (
  <Clickable label="Sign up" onClick={() => become('new')}>{props.children}</Clickable>
)
export const SignInButton = (props: { children?: ReactNode; mode?: string }) => (
  <Clickable label="Sign in" onClick={() => window.location.assign('/sign-in')}>{props.children}</Clickable>
)
export const SignOutButton = (props: { children?: ReactNode }) => (
  <Clickable label="Sign out" onClick={signOut}>{props.children}</Clickable>
)

export function UserButton(_props: { afterSignOutUrl?: string }) {
  const { user } = useUser()
  const [open, setOpen] = useState(false)
  if (!user) return null
  return (
    <span className="relative inline-block">
      <button
        type="button"
        aria-label="Account menu"
        onClick={() => setOpen(!open)}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white"
      >
        {user.firstName[0]}
      </button>
      {open ? (
        <span className="absolute right-0 z-50 mt-2 block w-44 rounded-xl border bg-white p-2 text-left shadow-lg">
          <span className="block px-2 py-1 text-xs text-slate-500">{user.fullName} (made up)</span>
          <button type="button" onClick={signOut} className="block w-full rounded-lg px-2 py-2 text-left text-sm hover:bg-slate-100">
            Sign out
          </button>
        </span>
      ) : null}
    </span>
  )
}

function Choose({ title }: { title: string }) {
  const people: [Who, string][] = [['client', 'Pet owner'], ['contractor', 'Sitter'], ['admin', 'Admin'], ['new', 'Brand new sign-up']]
  return (
    <div className="m-4 w-full max-w-sm rounded-2xl border bg-white p-6 shadow">
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-slate-600">This is the demo. No account or password: pick a made-up person.</p>
      <div className="mt-4 grid gap-2">
        {people.map(([who, label]) => (
          <button key={who} type="button" onClick={() => become(who)} className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white">
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
export const SignIn = (_props: Record<string, unknown>) => <Choose title="Sign in" />
export const SignUp = (_props: Record<string, unknown>) => <Choose title="Sign up" />
