// No mail leaves the demo.
const transporter = {
  sendMail: async (_message: unknown) => ({ messageId: 'demo-not-sent' }),
  verify: (done?: (error: null, ok: boolean) => void) => {
    done?.(null, true)
    return Promise.resolve(true)
  },
}
export const createTransport = (_options?: unknown) => transporter
export default { createTransport }
