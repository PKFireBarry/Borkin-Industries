// Stand-in for firebase/firestore, backed by the demo database.
import { allDocs, putDoc, randomId } from '../store'

export class Timestamp {
  constructor(public seconds: number, public nanoseconds: number) {}
  static fromMillis(ms: number) {
    return new Timestamp(Math.floor(ms / 1000), (ms % 1000) * 1e6)
  }
  static fromDate(date: Date) {
    return Timestamp.fromMillis(date.getTime())
  }
  static now() {
    return Timestamp.fromMillis(Date.now())
  }
  toMillis() {
    return this.seconds * 1000 + Math.floor(this.nanoseconds / 1e6)
  }
  toDate() {
    return new Date(this.toMillis())
  }
}
export type DocumentData = Record<string, any>
export type FieldValue = unknown

type Ref = { kind: 'doc' | 'col'; path: string; id: string }
type Constraint = { where?: [string, string, any]; order?: [string, string]; max?: number }
type Query = { kind: 'query'; path: string; constraints: Constraint[] }

const db = { kind: 'db', path: '' }
export const getFirestore = (_app?: unknown) => db

const ref = (kind: 'doc' | 'col', path: string): Ref => ({ kind, path, id: path.split('/').pop()! })
const join = (...parts: string[]) => parts.filter(Boolean).join('/')

export function doc(parent: any, ...segments: string[]): any {
  if (!segments.length && parent.kind === 'col') return ref('doc', join(parent.path, randomId('d')))
  return ref('doc', join(parent.path, ...segments))
}
export function collection(parent: any, ...segments: string[]): any {
  return ref('col', join(parent.path, ...segments))
}

export const where = (field: string, op: string, value: unknown): Constraint => ({ where: [field, op, value] })
export const orderBy = (field: string, direction = 'asc'): Constraint => ({ order: [field, direction] })
export const limit = (max: number): Constraint => ({ max })
export const query = (source: any, ...constraints: Constraint[]): any => ({
  kind: 'query',
  path: source.path,
  constraints: [...(source.constraints || []), ...constraints],
})

// Stored form is plain JSON; Timestamps travel as { __ts: milliseconds }.
function toStored(value: any): any {
  if (value instanceof Timestamp) return { __ts: value.toMillis() }
  if (value instanceof Date) return { __ts: value.getTime() }
  if (Array.isArray(value)) return value.map(toStored)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => [k, toStored(v)]),
    )
  }
  return value
}
function fromStored(value: any): any {
  if (Array.isArray(value)) return value.map(fromStored)
  if (value && typeof value === 'object') {
    if (typeof value.__ts === 'number') return Timestamp.fromMillis(value.__ts)
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fromStored(v)]))
  }
  return value
}

const read = (data: any, field: string) => field.split('.').reduce((v, k) => v?.[k], data)
const comparable = (v: any) => (v && typeof v.__ts === 'number' ? v.__ts : v instanceof Timestamp ? v.toMillis() : v)

function matches(data: any, [field, op, wanted]: [string, string, any]) {
  const value = comparable(read(data, field))
  const target = comparable(toStored(wanted))
  if (op === '==') return value === target
  if (op === '!=') return value !== undefined && value !== target
  if (op === 'in') return (wanted as any[]).includes(value)
  if (op === 'array-contains') return Array.isArray(value) && value.includes(wanted)
  if (value === undefined || value === null) return false
  if (op === '>=') return value >= target
  if (op === '<=') return value <= target
  if (op === '>') return value > target
  if (op === '<') return value < target
  return false
}

function docSnapshot(path: string, data: any): any {
  const found = data !== undefined
  return {
    id: path.split('/').pop()!,
    ref: ref('doc', path),
    exists: () => found,
    data: () => (found ? fromStored(data) : undefined),
    get: (field: string) => (found ? fromStored(read(data, field)) : undefined),
  }
}

export async function getDoc(target: any) {
  return docSnapshot(target.path, (await allDocs()).get(target.path))
}

export async function getDocs(source: any) {
  const prefix = source.path + '/'
  let rows = [...(await allDocs())].filter(([path]) => path.startsWith(prefix) && !path.slice(prefix.length).includes('/'))
  const constraints: Constraint[] = source.constraints || []
  for (const c of constraints) if (c.where) rows = rows.filter(([, data]) => matches(data, c.where!))
  for (const c of [...constraints].reverse()) {
    if (!c.order) continue
    const [field, direction] = c.order
    rows.sort(([, a], [, b]) => {
      const x = comparable(read(a, field))
      const y = comparable(read(b, field))
      return (x > y ? 1 : x < y ? -1 : 0) * (direction === 'desc' ? -1 : 1)
    })
  }
  const max = constraints.find((c) => c.max !== undefined)?.max
  if (max !== undefined) rows = rows.slice(0, max)
  const docs = rows.map(([path, data]) => docSnapshot(path, data))
  return { docs, size: docs.length, empty: !docs.length, forEach: (fn: (d: any) => void) => docs.forEach(fn) }
}

export const serverTimestamp = () => ({ __op: 'time' })
export const increment = (by: number) => ({ __op: 'add', by })
export const arrayUnion = (...items: unknown[]) => ({ __op: 'union', items })
export const arrayRemove = (...items: unknown[]) => ({ __op: 'remove', items })

function resolve(value: any, before: any): any {
  if (value?.__op === 'time') return { __ts: Date.now() }
  if (value?.__op === 'add') return (Number(before) || 0) + value.by
  if (value?.__op === 'union' || value?.__op === 'remove') {
    const list: any[] = Array.isArray(before) ? before : []
    const items = value.items.map(toStored).map((i: unknown) => JSON.stringify(i))
    if (value.__op === 'remove') return list.filter((e) => !items.includes(JSON.stringify(e)))
    const have = list.map((e) => JSON.stringify(e))
    return [...list, ...items.filter((i: string) => !have.includes(i)).map((i: string) => JSON.parse(i))]
  }
  if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date) && !(value instanceof Timestamp)) {
    return Object.fromEntries(
      Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => [k, resolve(v, before?.[k])]),
    )
  }
  return toStored(value)
}

const isMap = (v: any) => v && typeof v === 'object' && !Array.isArray(v) && !v.__ts && !v.__op && !(v instanceof Date) && !(v instanceof Timestamp)
function merge(before: any, value: any): any {
  if (!isMap(value) || !isMap(before)) return resolve(value, before)
  const out: any = { ...before }
  for (const [k, v] of Object.entries(value)) if (v !== undefined) out[k] = merge(before[k], v)
  return out
}

export async function setDoc(target: any, data: any, options?: { merge?: boolean }) {
  const before = (await allDocs()).get(target.path)
  await putDoc(target.path, options?.merge && before ? merge(before, data) : resolve(data, undefined))
}

export async function updateDoc(target: any, data: any, ...rest: any[]) {
  const before = (await allDocs()).get(target.path)
  if (!before) throw Object.assign(new Error('No record to update: ' + target.path), { code: 'not-found' })
  const fields = typeof data === 'string' ? { [data]: rest[0] } : data
  const next = structuredClone(before)
  for (const [field, value] of Object.entries(fields)) {
    if (value === undefined) continue
    const keys = field.split('.')
    const last = keys.pop()!
    const holder = keys.reduce((o, k) => (o[k] ??= {}), next)
    holder[last] = resolve(value, holder[last])
  }
  await putDoc(target.path, next)
}

export async function addDoc(source: any, data: any) {
  const target = doc(source)
  await setDoc(target, data)
  return target
}

export async function deleteDoc(target: any) {
  await putDoc(target.path, null)
}

export function writeBatch(_db?: unknown) {
  const steps: (() => Promise<void>)[] = []
  const batch = {
    set: (t: any, d: any, o?: { merge?: boolean }) => (steps.push(() => setDoc(t, d, o)), batch),
    update: (t: any, d: any) => (steps.push(() => updateDoc(t, d)), batch),
    delete: (t: any) => (steps.push(() => deleteDoc(t)), batch),
    commit: async () => {
      for (const step of steps) await step()
    },
  }
  return batch
}

export function onSnapshot(target: any, next: (s: any) => void, failed?: (e: unknown) => void) {
  let last = ''
  let stopped = false
  const check = async () => {
    try {
      const snap: any = target.kind === 'doc' ? await getDoc(target) : await getDocs(target)
      const now = JSON.stringify(target.kind === 'doc' ? snap.data() : snap.docs.map((d: any) => [d.id, d.data()]))
      if (!stopped && now !== last) {
        last = now
        next(snap)
      }
    } catch (error) {
      failed?.(error)
    }
  }
  check()
  const timer = setInterval(check, 1500)
  return () => {
    stopped = true
    clearInterval(timer)
  }
}
