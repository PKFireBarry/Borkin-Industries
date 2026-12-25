// Stand-in for lib/auth/completion-tokens. The demo shows its emails, links and
// all, so those links must never be signed with a real secret: anyone who can
// edit their own cookies could otherwise have one made for a real booking.
import { createHmac } from 'crypto'

export const generateCompletionToken = (bookingId: string, clientId: string) =>
  createHmac('sha256', 'demo-only-not-a-secret').update(`${bookingId}:${clientId}`).digest('hex')

export const verifyCompletionToken = (bookingId: string, clientId: string, token: string) =>
  token === generateCompletionToken(bookingId, clientId)
