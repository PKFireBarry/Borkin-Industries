import { buildEmail, firstName, type Email } from '../layout'

/** News is about the service people already use. An offer sells something, so it only goes to people who said yes to offers. */
export type AnnouncementKind = 'news' | 'offer'

export interface Announcement {
  kind: AnnouncementKind
  heading: string
  /** Empty lines split it into paragraphs. */
  message: string
  button?: { label: string; path: string }
}

/** Added to the front of the subject, so the team's Gmail can file it. */
export const ANNOUNCEMENT_LABEL: Record<AnnouncementKind, string> = { news: 'Borkin News', offer: 'Borkin Offer' }

/** Written by the team on the admin email page and sent to many people, one email each. */
export function createAnnouncementEmail(
  { kind, heading, message, button }: Announcement,
  person: { name: string },
  offer?: { address: string; unsubscribePath: string }
): Email {
  const paragraphs = message.split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter(Boolean)
  return buildEmail({
    subject: `${ANNOUNCEMENT_LABEL[kind]} - ${heading}`,
    preview: (paragraphs[0] || '').slice(0, 120),
    tone: kind === 'offer' ? 'butter' : 'lilac',
    icon: kind === 'offer' ? 'price' : 'heart',
    heading,
    greeting: `Hi ${firstName(person.name)},`,
    intro: paragraphs,
    card: [],
    action: button,
    reason: kind === 'offer' ? 'You got this because you asked for news and offers from Borkin Industries.' : 'You got this because you have an account with Borkin Industries.',
    ...(kind === 'offer' && offer && { offer }),
  })
}
