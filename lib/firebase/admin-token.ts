import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'

/**
 * Server only. Signs Firebase custom tokens with the service account in
 * FIREBASE_SERVICE_ACCOUNT_KEY (the whole JSON file as one value).
 */
const APP_NAME = 'token-signer'

export function hasServiceKey() {
  return Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
}

export async function signToken(uid: string, claims: Record<string, unknown>): Promise<string> {
  let signer = getApps().find((a) => a.name === APP_NAME)
  if (!signer) {
    let account
    try {
      account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY || '')
    } catch {
      // Never log the parse error: it can quote part of the key.
      throw new Error('FIREBASE_SERVICE_ACCOUNT_KEY is not valid JSON')
    }
    signer = initializeApp({ credential: cert(account) }, APP_NAME)
  }
  return getAuth(signer).createCustomToken(uid, claims)
}
