import { db } from '../../firebase'
import { doc, setDoc, getDoc, collection, getDocs, query, where } from 'firebase/firestore'
import type { Client } from '@/types/client'
import { api, currentUid, inBrowser } from '@/lib/firebase/browser'

/** In the browser only your own record is read directly. */
const otherPersons = (id: string) => inBrowser() && currentUid() !== id
const clientUrl = (id: string) => `/api/clients/${encodeURIComponent(id)}`

export async function updateClientProfile(clientId: string, profile: Partial<Client>) {
  const clientRef = doc(db, 'clients', clientId)
  await setDoc(clientRef, profile, { merge: true })
}

export async function getClientProfile(clientId: string): Promise<Client | null> {
  if (otherPersons(clientId)) return api<Client | null>(clientUrl(clientId))
  const clientRef = doc(db, 'clients', clientId)
  const snapshot = await getDoc(clientRef)
  if (!snapshot.exists()) return null
  return snapshot.data() as Client
}

export async function getClientById(clientId: string): Promise<Client | null> {
  if (otherPersons(clientId)) return api<Client | null>(clientUrl(clientId))
  const clientRef = doc(db, 'clients', clientId)
  const snapshot = await getDoc(clientRef)
  if (!snapshot.exists()) return null
  return { id: snapshot.id, ...snapshot.data() } as Client
}

export async function getPetsByIds(clientId: string, petIds: string[]): Promise<any[]> {
  if (!petIds.length) return []
  if (otherPersons(clientId)) return api<any[]>(`${clientUrl(clientId)}?petIds=${petIds.map(encodeURIComponent).join(',')}`)
  const petsRef = collection(db, 'clients', clientId, 'pets')
  const q = query(petsRef, where('id', 'in', petIds))
  const snapshot = await getDocs(q)
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
} 