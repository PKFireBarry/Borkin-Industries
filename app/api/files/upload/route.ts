import { NextRequest, NextResponse } from 'next/server'
import { getCaller, unauthorized } from '@/lib/auth/api-guard'
import { isFileKind, MAX_FILE_BYTES, MAX_FILE_MB, newPath, readPath, uploadProblem } from '@/lib/files/rules'
import { saveFile } from '@/lib/files/store'

const refuse = (error: string, status = 400) => NextResponse.json({ error }, { status })

/** Keeps one file for the signed-in person, always under their own ID. */
export async function POST(request: NextRequest) {
  const caller = await getCaller()
  if (!caller) return unauthorized()

  const kind = request.nextUrl.searchParams.get('kind')
  if (!isFileKind(kind)) return refuse('Unknown kind of file.')
  if (Number(request.headers.get('content-length')) > MAX_FILE_BYTES) {
    return refuse(`The file must be ${MAX_FILE_MB} MB or smaller.`, 413)
  }

  const bytes = new Uint8Array(await request.arrayBuffer())
  const problem = uploadProblem(kind, bytes)
  if (problem) return refuse(problem)

  try {
    const path = newPath(kind, caller.userId, bytes)
    return NextResponse.json({ url: await saveFile(path, bytes, readPath(path)!.contentType) })
  } catch (error) {
    console.error('[files] Upload failed:', (error as Error).message)
    return refuse('The upload failed. Please try again.', 500)
  }
}
