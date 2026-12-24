// Loaded when first used: this file also sits in bundles that never read or
// write (middleware, and the server render of browser components).
const cookies = async () => (await import('next/headers')).cookies()

// A page that is still rendering cannot set cookies, so what it writes is kept
// for that request only.
const unsaved = new WeakMap<object, Map<string, string | null>>()

export async function readCookies(): Promise<Record<string, string>> {
  const jar = await cookies()
  const all = Object.fromEntries(jar.getAll().map((c) => [c.name, c.value]))
  for (const [name, value] of unsaved.get(jar) ?? []) {
    if (value === null) delete all[name]
    else all[name] = value
  }
  return all
}

export async function writeCookie(name: string, value: string | null) {
  const jar = await cookies()
  try {
    if (value === null) jar.delete(name)
    else jar.set(name, value, { path: '/', sameSite: 'lax', maxAge: 604800 })
  } catch {
    const kept = unsaved.get(jar) ?? new Map<string, string | null>()
    kept.set(name, value)
    unsaved.set(jar, kept)
  }
}
