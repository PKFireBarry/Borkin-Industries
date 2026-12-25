export async function readCookies(): Promise<Record<string, string>> {
  const all: Record<string, string> = {}
  for (const part of document.cookie.split('; ')) {
    const at = part.indexOf('=')
    if (at > 0) all[part.slice(0, at)] = part.slice(at + 1)
  }
  return all
}

export async function writeCookie(name: string, value: string | null) {
  const age = value === null ? 0 : 604800
  document.cookie = `${name}=${value ?? ''}; path=/; samesite=lax; max-age=${age}`
}
