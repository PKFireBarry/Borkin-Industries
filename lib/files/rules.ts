/**
 * Where uploaded files live, what may be uploaded, and who may open what.
 * Every path carries its owner's ID: photos/<kind>/<owner>/<random>.<type> and
 * w9s/<owner>/<random>.pdf.
 */
export const PHOTO_KINDS = ['avatar', 'sitter', 'pet'] as const
export type PhotoKind = (typeof PHOTO_KINDS)[number]
export type FileKind = PhotoKind | 'w9'

/** Vercel refuses request bodies over 4.5 MB, so stop a little earlier. */
export const MAX_FILE_MB = 4
export const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  pdf: 'application/pdf',
}

export const isFileKind = (kind: unknown): kind is FileKind =>
  kind === 'w9' || (PHOTO_KINDS as readonly unknown[]).includes(kind)

/** The real type, read from the first bytes. The name and stated type can lie. */
export function fileExtension(bytes: Uint8Array): keyof typeof TYPES | null {
  const starts = (text: string, at = 0) => [...text].every((c, i) => bytes[at + i] === c.charCodeAt(0))
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg'
  if (bytes[0] === 0x89 && starts('PNG', 1)) return 'png'
  if (starts('RIFF') && starts('WEBP', 8)) return 'webp'
  if (starts('GIF8')) return 'gif'
  if (starts('%PDF-')) return 'pdf'
  return null
}

/** Why this file can't be kept, or null when it can. */
export function uploadProblem(kind: FileKind, bytes: Uint8Array): string | null {
  if (!bytes.length) return 'That file is empty.'
  if (bytes.length > MAX_FILE_BYTES) return `The file must be ${MAX_FILE_MB} MB or smaller.`
  const extension = fileExtension(bytes)
  if (kind === 'w9') return extension === 'pdf' ? null : 'Only PDF files are accepted for the W-9.'
  return extension && extension !== 'pdf' ? null : 'Please choose a JPG, PNG, WebP or GIF photo.'
}

export function newPath(kind: FileKind, ownerId: string, bytes: Uint8Array): string {
  const name = `${ownerId}/${crypto.randomUUID()}.${fileExtension(bytes)}`
  return kind === 'w9' ? `w9s/${name}` : `photos/${kind}/${name}`
}

const PATH = /^(?:(w9s)|photos\/(?:avatar|sitter|pet))\/([A-Za-z0-9_-]+)\/[0-9a-f-]{36}\.(jpg|png|webp|gif|pdf)$/

/** Splits a stored path, or null for anything that isn't exactly one of ours. */
export function readPath(path: string) {
  const match = PATH.exec(path)
  if (!match) return null
  const [, w9, ownerId, extension] = match
  if (Boolean(w9) !== (extension === 'pdf')) return null
  return { private: Boolean(w9), ownerId, contentType: TYPES[extension] }
}

/** Tax forms open for their sitter and admins only. Photos open for anyone signed in. */
export const mayOpen = (file: { private: boolean; ownerId: string }, caller: { userId: string; isAdmin: boolean }) =>
  !file.private || caller.isAdmin || caller.userId === file.ownerId
