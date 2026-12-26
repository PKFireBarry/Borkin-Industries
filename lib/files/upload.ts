import { MAX_FILE_BYTES, MAX_FILE_MB, type FileKind } from '@/lib/files/rules'

/** Sends a file from the browser and returns the address to save with the record. */
export async function uploadFile(file: File, kind: FileKind): Promise<string> {
  if (file.size > MAX_FILE_BYTES) throw new Error(`The file must be ${MAX_FILE_MB} MB or smaller.`)
  const response = await fetch(`/api/files/upload?kind=${kind}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: file,
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result?.url) throw new Error(result?.error || 'The upload failed. Please try again.')
  return result.url
}
