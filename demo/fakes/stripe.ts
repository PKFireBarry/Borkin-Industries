// Stand-in for the Stripe server library. No money exists here.
import { allDocs, putDoc, randomId } from '../store'

const path = (kind: string, id: string) => `demo_stripe/${kind}/${id}`
async function get(kind: string, id: string) {
  const found = (await allDocs()).get(path(kind, id))
  if (!found) throw new Error(`No such demo ${kind}: ${id}`)
  return structuredClone(found)
}
async function save(kind: string, value: any) {
  await putDoc(path(kind, value.id), value)
  return value
}
async function list(kind: string, keep: (v: any) => boolean) {
  const prefix = path(kind, '')
  return { data: [...(await allDocs())].filter(([p, v]) => p.startsWith(prefix) && keep(v)).map(([, v]) => structuredClone(v)) }
}
const change = async (id: string, fields: object) => save('intents', { ...(await get('intents', id)), ...fields })
const local = (url: string) => {
  const parsed = new URL(url, 'http://demo.invalid')
  return parsed.pathname + parsed.search
}

export default class Stripe {
  constructor(_key?: string, _options?: unknown) {}
  customers = {
    create: async (data: any) => save('customers', { ...data, id: randomId('cus_demo_'), invoice_settings: {} }),
    retrieve: async (id: string) => get('customers', id),
  }
  paymentMethods = {
    list: async ({ customer }: { customer: string; type?: string; limit?: number }) => list('cards', (c) => c.customer === customer),
  }
  paymentIntents = {
    create: async (data: any) => {
      const id = randomId('pi_demo_')
      return save('intents', {
        ...data, id, client_secret: `${id}_secret_demo`, created: Math.floor(Date.now() / 1000),
        status: data.payment_method ? 'requires_confirmation' : 'requires_payment_method',
      })
    },
    retrieve: async (id: string) => get('intents', id),
    update: async (id: string, data: object) => change(id, data),
    confirm: async (id: string) => change(id, { status: 'requires_capture' }),
    capture: async (id: string) => change(id, { status: 'succeeded' }),
    cancel: async (id: string) => change(id, { status: 'canceled' }),
    list: async ({ customer }: { customer?: string; limit?: number }) => list('intents', (i) => i.customer === customer),
  }
  accounts = {
    create: async (data: any) =>
      save('accounts', {
        ...data, id: randomId('acct_demo_'), details_submitted: false, payouts_enabled: false, charges_enabled: false,
        external_accounts: { data: [] }, requirements: { currently_due: ['bank account'], eventually_due: [], pending_verification: [] },
      }),
    retrieve: async (id: string, _options?: unknown) => get('accounts', id),
  }
  accountLinks = {
    create: async (data: { account: string; return_url: string }) => ({
      url: `/demo/stripe?account=${data.account}&back=${encodeURIComponent(local(data.return_url))}`,
    }),
  }
  billingPortal = {
    sessions: {
      create: async (data: { customer: string; return_url: string }) => ({
        url: `/demo/stripe?customer=${data.customer}&back=${encodeURIComponent(local(data.return_url))}`,
      }),
    },
  }
  charges = { retrieve: async (id: string) => ({ id, balance_transaction: null }) }
  balanceTransactions = { retrieve: async (id: string) => ({ id, fee: 0 }) }
  transfers = {
    list: async ({ destination }: { destination: string; limit?: number }) => {
      const paid = await list('intents', (i) => i.status === 'succeeded' && i.transfer_data?.destination === destination)
      return {
        data: paid.data.map((i: any) => ({
          id: `tr_${i.id}`, amount: i.transfer_data.amount, currency: 'usd', created: i.created, description: 'Demo booking',
        })),
      }
    },
  }
}
