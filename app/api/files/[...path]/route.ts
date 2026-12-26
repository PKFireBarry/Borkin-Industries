import { NextRequest, NextResponse } from 'next/server'
import { forbidden, getCaller, unauthorized } from '@/lib/auth/api-guard'
import { mayOpen, readPath } from '@/lib/files/rules'
import { openFile } from '@/lib/files/store'

const missing = () => NextResponse.json({ error: 'File not found' }, { status: 404 })

/** Opens a stored file, after checking who is asking. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const caller = await getCaller()
  if (!caller) return unauthorized()

  const path = (await params).path.join('/')
  const file = readPath(path)
  if (!file) return missing()
  if (!mayOpen(file, caller)) return forbidden()

  try {
    const stream = await openFile(path)
    if (!stream) return missing()
    return new NextResponse(stream, {
      headers: { 'Content-Type': file.contentType, 'Content-Disposition': 'inline' },
    })
  } catch (error) {
    console.error('[files] Could not open a file:', (error as Error).message)
    return NextResponse.json({ error: 'File unavailable' }, { status: 500 })
  }
}
