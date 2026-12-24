// A small compressor, so the demo's records fit in cookies. Output uses only
// characters a cookie can hold.
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

export function pack(text: string): string {
  const bytes = new TextEncoder().encode(text)
  const dictionary = new Map<number, number>()
  let next = 256
  let out = ''
  let word = -1
  const emit = (code: number) => {
    out += ALPHABET[code >> 6] + ALPHABET[code & 63]
  }
  for (const byte of bytes) {
    if (word < 0) {
      word = byte
      continue
    }
    const key = word * 256 + byte
    const found = dictionary.get(key)
    if (found !== undefined) {
      word = found
      continue
    }
    emit(word)
    if (next < 4096) dictionary.set(key, next++)
    else {
      dictionary.clear()
      next = 256
    }
    word = byte
  }
  if (word >= 0) emit(word)
  return out
}

export function unpack(packed: string): string {
  const bytes: number[] = []
  let entries = new Map<number, number[]>()
  let next = 256
  let previous: number[] | null = null
  const entry = (code: number) => (code < 256 ? [code] : entries.get(code))
  for (let i = 0; i + 1 < packed.length; i += 2) {
    const code = ALPHABET.indexOf(packed[i]) * 64 + ALPHABET.indexOf(packed[i + 1])
    if (previous) {
      if (next < 4096) {
        const first = code === next ? previous[0] : entry(code)![0]
        entries.set(next++, [...previous, first])
      } else {
        entries = new Map()
        next = 256
      }
    }
    const current: number[] = entry(code)!
    for (const byte of current) bytes.push(byte)
    previous = current
  }
  return new TextDecoder().decode(new Uint8Array(bytes))
}
