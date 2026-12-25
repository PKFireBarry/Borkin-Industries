// Who the visitor is pretending to be, and how far through setup they are.
export type Who = 'visitor' | 'new' | 'client' | 'contractor' | 'admin'
export type ClientStage = 'new' | 'partial' | 'ready'
export type ContractorStage = 'new' | 'applied' | 'approved' | 'ready'
export interface Persona {
  who: Who
  client: ClientStage
  contractor: ContractorStage
}

export const DEFAULT_PERSONA: Persona = { who: 'visitor', client: 'ready', contractor: 'ready' }

export const USERS = {
  new: { id: 'demo_new', firstName: 'Alex', lastName: 'Morgan', email: 'alex@example.com' },
  client: { id: 'demo_client', firstName: 'Alex', lastName: 'Morgan', email: 'alex@example.com' },
  contractor: { id: 'demo_contractor', firstName: 'Sam', lastName: 'Rivera', email: 'sam@example.com' },
  admin: { id: 'demo_admin', firstName: 'Casey', lastName: 'Admin', email: 'casey@example.com' },
} as const

export const HOME: Record<Who, string> = {
  visitor: '/',
  new: '/select-role',
  client: '/dashboard',
  contractor: '/dashboard/contractor',
  admin: '/admin',
}

export function userFor(persona: Persona) {
  if (persona.who === 'visitor') return null
  const base = USERS[persona.who]
  const role = persona.who === 'new' ? undefined : persona.who
  const email = { id: `email_${base.id}`, emailAddress: base.email, verification: { status: 'verified' } }
  return {
    id: base.id,
    firstName: base.firstName,
    lastName: base.lastName,
    fullName: `${base.firstName} ${base.lastName}`,
    username: base.firstName.toLowerCase(),
    imageUrl: '/logo.png',
    // "Just signed up" stands for an email sign-up, which has no picture. The others came through Google.
    hasImage: !(persona.who === 'new' || (persona.who === 'client' && persona.client === 'new') || (persona.who === 'contractor' && persona.contractor === 'new')),
    publicMetadata: (role ? { role } : {}) as { role?: string },
    primaryEmailAddressId: email.id,
    primaryEmailAddress: email,
    emailAddresses: [email],
  }
}

export const PERSONA_COOKIE = 'demo_who'

export function parsePersona(value: string | undefined): Persona {
  if (!value) return DEFAULT_PERSONA
  const [who, client, contractor] = value.split('.')
  return {
    who: (['visitor', 'new', 'client', 'contractor', 'admin'].includes(who) ? who : 'visitor') as Who,
    client: (['new', 'partial', 'ready'].includes(client) ? client : 'ready') as ClientStage,
    contractor: (['new', 'applied', 'approved', 'ready'].includes(contractor) ? contractor : 'ready') as ContractorStage,
  }
}

export const formatPersona = (p: Persona) => `${p.who}.${p.client}.${p.contractor}`
