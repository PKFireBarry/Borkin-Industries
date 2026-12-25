// Sends the emails. Every one leaves through deliver(), so the sender name, the
// address and the plain text version are the same everywhere.
import nodemailer from 'nodemailer'
import { BUSINESS, type Email } from './layout'
import {
  createAdminPriceUpdatedClientEmail,
  createAdminPriceUpdatedContractorEmail,
  createApplicationApprovedEmail,
  createApplicationDeclinedEmail,
  createApplicationReceivedEmail,
  createBookingApprovedClientEmail,
  createBookingCompletedClientEmail,
  createBookingDeclinedClientEmail,
  createBookingRequestClientEmail,
  createCompletionReminderEmail,
  createContactCompanyEmail,
  createContactReplyEmail,
  createContractorCancelledClientEmail,
  createGigCancelledContractorEmail,
  createNewApplicationTeamEmail,
  createNewGigRequestContractorEmail,
  createNewMessageEmail,
  createOwnCancellationClientEmail,
  createPaymentFailureEmail,
  createPaymentReleasedContractorEmail,
  createRequestWithdrawnContractorEmail,
  createServicesUpdatedClientEmail,
  createServicesUpdatedContractorEmail,
  createVisitReminderClientEmail,
  createVisitReminderContractorEmail,
  type Applicant,
  type ContactMessage,
} from './templates'
import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { Message } from '@/types/messaging'
import type { PlatformService } from '@/types/service'

type BookedServices = NonNullable<Booking['services']>

const createTransporter = () =>
  nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  })

/** Sends one email. Throws when it does not go out. */
export async function deliver(to: string, email: Email, options: { replyTo?: string; unsubscribeUrl?: string } = {}) {
  return createTransporter().sendMail({
    from: `"${BUSINESS.name}" <${process.env.SMTP_FROM}>`,
    to,
    ...(options.replyTo && { replyTo: options.replyTo }),
    // Lets the inbox show its own unsubscribe button.
    ...(options.unsubscribeUrl && {
      headers: { 'List-Unsubscribe': `<${options.unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    }),
    subject: email.subject,
    html: email.html,
    text: email.text,
    // The demo's stand-in mailer lists the email on screen instead of sending it.
    ...(process.env.NEXT_PUBLIC_DEMO === '1' && { content: email.content }),
  })
}

/** Sends without letting a mail problem break what the person was doing. True when it went out. */
async function tryDeliver(what: string, to: string | undefined, write: () => Email): Promise<boolean> {
  if (!to) return false
  try {
    await deliver(to, write())
    return true
  } catch (error) {
    console.error(`Email not sent (${what}):`, error)
    return false
  }
}

export async function sendBookingCreatedNotifications(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[]) {
  await Promise.all([
    tryDeliver('booking request, owner', client.email, () => createBookingRequestClientEmail(booking, client, contractor, services)),
    tryDeliver('booking request, sitter', contractor.email, () => createNewGigRequestContractorEmail(booking, client, contractor, services)),
  ])
}

export async function sendBookingApprovedNotification(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[]) {
  await tryDeliver('booking approved', client.email, () => createBookingApprovedClientEmail(booking, client, contractor, services))
}

export async function sendBookingDeclinedNotification(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[]) {
  await tryDeliver('booking declined', client.email, () => createBookingDeclinedClientEmail(booking, client, contractor, services))
}

/** The sitter cancelled, so the owner is told. */
export async function sendBookingCancelledNotification(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[]) {
  await tryDeliver('cancelled by sitter', client.email, () => createContractorCancelledClientEmail(booking, client, contractor, services))
}

/** The owner cancelled. Both are told: the sitter by whether they had accepted it yet. */
export async function sendOwnerCancelledNotifications(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[]) {
  const toSitter = booking.status === 'pending' ? createRequestWithdrawnContractorEmail : createGigCancelledContractorEmail
  await Promise.all([
    tryDeliver('cancelled by owner, sitter', contractor.email, () => toSitter(booking, client, contractor, services)),
    tryDeliver('cancelled by owner, owner', client.email, () => createOwnCancellationClientEmail(booking, client, contractor, services)),
  ])
}

/** True when at least one of the two went out. */
export async function sendVisitReminders(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[], daysAway: number) {
  const sent = await Promise.all([
    tryDeliver('visit reminder, owner', client.email, () => createVisitReminderClientEmail(booking, client, contractor, services, daysAway)),
    tryDeliver('visit reminder, sitter', contractor.email, () => createVisitReminderContractorEmail(booking, client, contractor, services, daysAway)),
  ])
  return sent.some(Boolean)
}

const teamInbox = () => process.env.SMTP_FROM || BUSINESS.email

export async function sendApplicationReceivedNotifications(applicant: Applicant) {
  await Promise.all([
    tryDeliver('application received', applicant.email, () => createApplicationReceivedEmail(applicant)),
    tryDeliver('new application, team', teamInbox(), () => createNewApplicationTeamEmail(applicant)),
  ])
}

export async function sendApplicationDecision(applicant: Applicant, approved: boolean) {
  await tryDeliver('application decision', applicant.email, () =>
    approved ? createApplicationApprovedEmail(applicant) : createApplicationDeclinedEmail(applicant))
}

export async function sendBookingCompletedReceipt(booking: Booking, client: Client, contractor: Contractor, services: PlatformService[]) {
  await tryDeliver('receipt', client.email, () => createBookingCompletedClientEmail(booking, client, contractor, services))
}

/** Tells the sitter their money is on its way. */
export async function sendPaymentReleasedNotification(booking: Booking, client: Client | null, contractor: Contractor, services: PlatformService[]) {
  await tryDeliver('payment released', contractor.email, () => createPaymentReleasedContractorEmail(booking, client, contractor, services))
}

/** Throws on failure: the automatic release waits for a delivered reminder, so a failed one must not count. */
export async function sendCompletionReminderEmail(
  booking: Booking,
  client: Client,
  contractor: Contractor,
  services: PlatformService[],
  completionUrl: string,
  reminderNumber: number
) {
  await deliver(client.email, createCompletionReminderEmail(booking, client, contractor, services, completionUrl, reminderNumber))
}

export async function sendPaymentFailureNotification(
  booking: Booking,
  client: Client,
  contractor: Contractor,
  services: PlatformService[],
  failureReason?: string
) {
  await tryDeliver('payment failure', client.email, () => createPaymentFailureEmail(booking, client, contractor, services, failureReason))
}

export async function sendNewMessageNotification(message: Message, recipientName: string, senderName: string, recipientEmail: string) {
  await tryDeliver('new message', recipientEmail, () => createNewMessageEmail(message, recipientName, senderName))
}

/** False when either the owner's or the sitter's email did not go out. */
export async function sendAdminPriceUpdatedNotifications(
  booking: Booking,
  client: Client,
  contractor: Contractor,
  services: PlatformService[],
  previousServices: BookedServices
): Promise<boolean> {
  const sent = await Promise.all([
    tryDeliver('new price, owner', client.email, () => createAdminPriceUpdatedClientEmail(booking, client, contractor, services, previousServices)),
    tryDeliver('new price, sitter', contractor.email, () => createAdminPriceUpdatedContractorEmail(booking, client, contractor, services, previousServices)),
  ])
  return sent.every(Boolean)
}

export async function sendServicesUpdatedNotification(
  booking: Booking,
  client: Client,
  contractor: Contractor,
  services: PlatformService[],
  previousServices?: BookedServices,
  previousDates?: { startDate: string; endDate: string; endTime?: string },
  statusReverted?: boolean
) {
  await Promise.all([
    tryDeliver('booking changed, sitter', contractor.email, () =>
      createServicesUpdatedContractorEmail(booking, client, contractor, services, previousServices, previousDates, statusReverted)),
    tryDeliver('booking changed, owner', client.email, () =>
      createServicesUpdatedClientEmail(booking, client, contractor, services, previousServices, previousDates, statusReverted)),
  ])
}

/** The contact form: one email to the team, and a reply to the person who wrote. */
export async function sendContactEmail(message: ContactMessage) {
  const [company, customer] = await Promise.all([
    // Pressing Reply in the inbox answers the person, not ourselves.
    deliver(teamInbox(), createContactCompanyEmail(message), { replyTo: message.email }),
    deliver(message.email, createContactReplyEmail(message)),
  ])
  return { success: true, companyMessageId: company.messageId, customerMessageId: customer.messageId }
}
