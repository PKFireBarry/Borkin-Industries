import type { Message } from '@/types/messaging'
import { buildEmail, firstName, type Email } from '../layout'
import { formatSentTime, paths } from '../utils'

/** To either side: someone wrote to them about a booking. */
export function createNewMessageEmail(message: Message, recipientName: string, senderName: string): Email {
  const sender = firstName(senderName)
  return buildEmail({
    subject: `New message from ${senderName}`,
    preview: message.text.slice(0, 120),
    tone: 'sky',
    icon: 'message',
    heading: `${sender} sent you a message`,
    greeting: `Hi ${firstName(recipientName)},`,
    intro: [],
    card: [{ kind: 'quote', text: message.text, from: senderName, sent: formatSentTime(message.timestamp) }],
    action: {
      label: `Reply to ${sender}`,
      path: paths.chat(message.chatId),
      note: `Please reply in the app. ${sender} won't see a reply to this email.`,
    },
    reason: 'You got this because someone messaged you about a booking.',
  })
}
