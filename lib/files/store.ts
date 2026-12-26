import { get, put } from '@vercel/blob'

/**
 * Server only. The private Vercel store. Nothing in it opens by its own address,
 * so files reach people only through /api/files, which checks who is asking.
 */
export async function saveFile(path: string, bytes: Uint8Array, contentType: string): Promise<string> {
  await put(path, Buffer.from(bytes), { access: 'private', contentType })
  return `/api/files/${path}`
}

export async function openFile(path: string): Promise<ReadableStream | null> {
  const file = await get(path, { access: 'private' })
  return file?.statusCode === 200 ? file.stream : null
}
