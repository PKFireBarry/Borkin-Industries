import { BUSINESS, buildEmail, firstName, type Email } from '../layout'

export interface ContactMessage {
  name: string
  email: string
  subject: string
  message: string
}

/** To the team: someone used the contact form. */
export function createContactCompanyEmail({ name, email, subject, message }: ContactMessage): Email {
  return buildEmail({
    subject: `Contact Form: ${subject}`,
    preview: message.slice(0, 120),
    tone: 'lilac',
    icon: 'mail',
    heading: `${firstName(name)} wrote to you`,
    intro: [],
    card: [
      { kind: 'rows', rows: [{ label: 'From', value: name }, { label: 'Email', value: email, href: `mailto:${email}` }, { label: 'About', value: subject }] },
      { kind: 'quote', text: message, from: name },
    ],
    action: { label: `Reply to ${firstName(name)}`, path: `mailto:${email}?subject=${encodeURIComponent(`Re: ${subject}`)}` },
    reason: 'This came from the contact form on your website.',
    internal: true,
  })
}

/**
 * To the person who wrote. Their message is not repeated: anyone can type someone
 * else's address into the form, and the reply would carry their words to them.
 */
export function createContactReplyEmail({ name }: ContactMessage): Email {
  return buildEmail({
    subject: `Thank you for contacting ${BUSINESS.name}`,
    preview: 'We got your message and will reply within 24 hours on business days.',
    tone: 'lilac',
    icon: 'heart',
    heading: 'Thanks for writing to us',
    greeting: `Hi ${firstName(name)},`,
    intro: [
      "We got your message and will get back to you within 24 hours during business days.",
      `If it's urgent, call us at ${BUSINESS.phone}. To add something, just reply to this email.`,
    ],
    card: [],
    action: { label: 'See our services', path: '/#services' },
    reason: 'You got this because this address was entered in our contact form.',
  })
}
