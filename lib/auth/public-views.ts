import { collection, getDocs, limit, query, where } from 'firebase/firestore'
import { db } from '@/firebase'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'

/**
 * Server only. What one account may see of another. Fields are listed by name,
 * so a new field stays private until someone adds it here.
 */
const CONTRACTOR_PUBLIC = [
  'name', 'email', 'phone', 'city', 'state', 'postalCode', 'profileImage', 'bio',
  'veterinarySkills', 'experience', 'certifications', 'education', 'drivingRange',
  'locationLat', 'locationLng', 'ratings', 'availability',
] as const

const CLIENT_FOR_CONTRACTOR = [
  'name', 'email', 'phone', 'address', 'city', 'state', 'postalCode', 'country', 'avatar',
  'bio', 'emergencyContact', 'petCareProvider', 'emergencyClinic', 'pets',
] as const

function pick(source: object, fields: readonly string[]) {
  return Object.fromEntries(Object.entries(source).filter(([key]) => fields.includes(key)))
}

export function publicContractor(contractor: Contractor, extra: { address?: boolean } = {}) {
  return {
    ...pick(contractor, extra.address ? [...CONTRACTOR_PUBLIC, 'address'] : CONTRACTOR_PUBLIC),
    id: contractor.id,
    application: { status: contractor.application?.status },
  }
}

export function clientForContractor(client: Client, id: string) {
  return { ...pick(client, CLIENT_FOR_CONTRACTOR), id }
}

/** Has this client ever sent this contractor a booking? */
export async function hasBookingBetween(clientId: string, contractorId: string) {
  const found = await getDocs(
    query(
      collection(db, 'bookings'),
      where('clientId', '==', clientId),
      where('contractorId', '==', contractorId),
      limit(1),
    ),
  )
  return !found.empty
}
