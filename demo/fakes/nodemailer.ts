// No mail leaves the demo. What would have been sent is kept for the Demo
// button's email list instead.
import type { EmailContent } from '@/lib/email/layout'
import { keepMail } from '../mail'

type Message = { to?: unknown; subject?: string; text?: string; html?: string; content?: EmailContent }

const transporter = {
  sendMail: async (message: Message) => {
    await keepMail(message)
    return { messageId: 'demo-not-sent' }
  },
  verify: (done?: (error: null, ok: boolean) => void) => {
    done?.(null, true)
    return Promise.resolve(true)
  },
}
export const createTransport = (_options?: unknown) => transporter
export default { createTransport }
