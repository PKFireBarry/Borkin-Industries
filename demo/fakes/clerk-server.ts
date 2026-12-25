// Stand-in for @clerk/nextjs/server and @clerk/clerk-sdk-node.
import { NextResponse } from 'next/server'
import { parsePersona, PERSONA_COOKIE, userFor, type Persona } from '../persona'

export type User = NonNullable<ReturnType<typeof userFor>>

async function currentPersona(): Promise<Persona> {
  const { getPersona } = await import('../store')
  return getPersona()
}

export async function currentUser() {
  return userFor(await currentPersona())
}

export async function auth() {
  const user = await currentUser()
  return { userId: user?.id ?? null }
}

const fromRequest = (req: any) => userFor(parsePersona(req.cookies.get(PERSONA_COOKIE)?.value))
export const getAuth = (req: unknown) => ({ userId: fromRequest(req)?.id ?? null })

async function updateUser(id: string, change: { publicMetadata?: { role?: string } }) {
  const role = change.publicMetadata?.role
  const { getPersona, setPersona, resetDocs } = await import('../store')
  const persona = await getPersona()
  if (id !== 'demo_new' || (role !== 'client' && role !== 'contractor')) return
  // A new sign-up who picks a side starts that side from the beginning.
  const next: Persona = { ...persona, who: role, [role]: 'new' }
  await resetDocs(role === 'client' ? 'demo_client' : 'demo_contractor')
  await setPersona(next)
}

const api = {
  users: {
    updateUser,
    getUser: async (id: string) => {
      const persona = await currentPersona()
      const all = (['client', 'contractor', 'admin', 'new'] as const).map((who) => userFor({ ...persona, who })!)
      return all.find((u) => u.id === id) ?? { ...all[0], id, emailAddresses: [] }
    },
  },
}
export const clerkClient = Object.assign(async () => api, api)

export function createRouteMatcher(patterns: string[]) {
  const tests = patterns.map((p) => new RegExp(`^${p}$`))
  return (req: any) => tests.some((t) => t.test(req.nextUrl.pathname))
}

class SendTo {
  constructor(public url: string) {}
}

export function clerkMiddleware(handler: (auth: any, req: any) => unknown) {
  return async (req: any) => {
    const userId = fromRequest(req)?.id ?? null
    const who = async () => ({ userId })
    const auth = Object.assign(who, {
      protect: async (options?: { unauthenticatedUrl?: string }) => {
        if (!userId) throw new SendTo(options?.unauthenticatedUrl ?? new URL('/sign-in', req.url).toString())
      },
    })
    try {
      return (await handler(auth, req)) ?? NextResponse.next()
    } catch (error) {
      if (error instanceof SendTo) return NextResponse.redirect(error.url)
      throw error
    }
  }
}
