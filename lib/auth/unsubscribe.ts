import { generateCompletionToken, verifyCompletionToken } from '@/lib/auth/completion-tokens'

const PURPOSE = 'stop-news-emails'

/** The signed query on a "Stop news and offers" link. It works without signing in. */
export const unsubscribeQuery = (clientId: string) =>
  `?u=${encodeURIComponent(clientId)}&t=${generateCompletionToken(PURPOSE, clientId)}`

export const isUnsubscribeLink = (clientId?: string | null, token?: string | null) =>
  Boolean(clientId && token && !clientId.includes('/') && verifyCompletionToken(PURPOSE, clientId, token))
