// Every email filled in with made-up people and bookings, so it can be looked at
// without sending anything. A new template gets a line here too.
import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import type { PlatformService } from '@/types/service'
import type { Email } from './layout'
import * as emails from './templates'

const client = {
  id: 'sample_owner', name: 'Alex Morgan', email: 'alex@example.com', phone: '555-0101',
  address: '4 Sample Street', city: 'Gainesville', state: 'FL', postalCode: '32601',
} as Client
const sitter = { id: 'sample_sitter', name: 'Sam Rivera', email: 'sam@example.com', phone: '555-0102' } as Contractor
const services = [
  { id: 'drop_in', name: 'Drop In' },
  { id: 'dog_walk', name: 'Dog Walks' },
  { id: 'overnight', name: 'Overnight Stays' },
  { id: 'bath', name: 'Bath' },
] as PlatformService[]

const common = {
  clientId: client.id, contractorId: sitter.id, petIds: [] as string[], status: 'pending' as const, paymentStatus: 'pending' as const, paymentIntentId: '',
  contractorName: sitter.name, contractorPhone: '555-0102', createdAt: '', updatedAt: '',
}
// Two nights at $65 and a $20 bath, less 10%.
const stay: Booking = {
  ...common, id: 'sample_stay',
  services: [
    { serviceId: 'overnight', paymentType: 'daily', unit: 'night', price: 6500 },
    { serviceId: 'bath', paymentType: 'one_time', price: 2000 },
  ],
  startDate: '2027-01-15', endDate: '2027-01-17', time: { startTime: '18:00', endTime: '08:00' }, numberOfDays: 3,
  baseServiceAmount: 135, platformFee: 6.75, stripeFee: 4.22, paymentAmount: 145.97, couponCode: 'DEMO10', couponDiscount: 15,
}
const visit: Booking = {
  ...common, id: 'sample_visit',
  services: [{ serviceId: 'drop_in', paymentType: 'one_time', price: 2000 }, { serviceId: 'dog_walk', paymentType: 'one_time', price: 1800 }],
  startDate: '2027-01-12', endDate: '2027-01-12', time: { startTime: '09:00', endTime: '10:00' }, numberOfDays: 1,
  baseServiceAmount: 38, platformFee: 1.9, stripeFee: 1.4, paymentAmount: 41.3,
}
const lowerPrice: Booking = {
  ...visit, services: [{ serviceId: 'drop_in', paymentType: 'one_time', price: 1500 }, visit.services[1]],
  baseServiceAmount: 33, platformFee: 1.65, stripeFee: 1.26, paymentAmount: 35.91,
}
const message = {
  id: 'sample_message', chatId: visit.id, senderId: sitter.id, receiverId: client.id, readBy: {}, timestamp: Date.parse('2027-01-11T22:05:00Z'),
  text: "Hi Alex! Does Biscuit get her breakfast before or after the walk?\nI'll bring a towel in case it rains.",
}
const contact = { name: 'Casey Wells', email: 'casey@example.com', subject: 'Care for two cats', message: 'Hello! Do you look after cats that need medication twice a day?\nWe travel in March.' }
const applicant = { name: 'Taylor Brooks', email: 'taylor@example.com', phone: '555-0103', city: 'Gainesville', state: 'FL' }
const oldDates = { startDate: '2027-01-14', endDate: '2027-01-16', endTime: '08:00' }
const confirmPath = `/dashboard/bookings?bookingId=${visit.id}`

export interface Sample {
  id: string
  name: string
  to: 'Pet owner' | 'Sitter' | 'Your team' | 'Applicant' | 'Anyone who writes in'
  email: Email
}

export const sampleEmails = (): Sample[] => [
  { id: 'request-owner', name: 'Request sent', to: 'Pet owner', email: emails.createBookingRequestClientEmail(stay, client, sitter, services) },
  { id: 'request-sitter', name: 'New gig request', to: 'Sitter', email: emails.createNewGigRequestContractorEmail(stay, client, sitter, services) },
  { id: 'approved', name: 'Booking confirmed', to: 'Pet owner', email: emails.createBookingApprovedClientEmail(stay, client, sitter, services) },
  { id: 'declined', name: 'Request declined', to: 'Pet owner', email: emails.createBookingDeclinedClientEmail(stay, client, sitter, services) },
  { id: 'changed-owner', name: 'Changes saved', to: 'Pet owner', email: emails.createServicesUpdatedClientEmail(stay, client, sitter, services, stay.services, oldDates, true) },
  { id: 'changed-sitter', name: 'Booking changed', to: 'Sitter', email: emails.createServicesUpdatedContractorEmail(stay, client, sitter, services, [stay.services[0]], oldDates, true) },
  { id: 'price-owner', name: 'New price', to: 'Pet owner', email: emails.createAdminPriceUpdatedClientEmail(lowerPrice, client, sitter, services, visit.services) },
  { id: 'price-sitter', name: 'New price', to: 'Sitter', email: emails.createAdminPriceUpdatedContractorEmail(lowerPrice, client, sitter, services, visit.services) },
  { id: 'cancelled-owner', name: 'Sitter cancelled', to: 'Pet owner', email: emails.createContractorCancelledClientEmail(stay, client, sitter, services) },
  { id: 'cancelled-sitter', name: 'Owner cancelled', to: 'Sitter', email: emails.createGigCancelledContractorEmail(stay, client, sitter, services) },
  { id: 'own-cancel', name: 'You cancelled', to: 'Pet owner', email: emails.createOwnCancellationClientEmail(stay, client, sitter, services) },
  { id: 'withdrawn', name: 'Request withdrawn', to: 'Sitter', email: emails.createRequestWithdrawnContractorEmail(stay, client, sitter, services) },
  { id: 'reminder-owner', name: 'Visit in a week', to: 'Pet owner', email: emails.createVisitReminderClientEmail(stay, client, sitter, services, 7) },
  { id: 'reminder-owner-day', name: 'Visit tomorrow', to: 'Pet owner', email: emails.createVisitReminderClientEmail(visit, client, sitter, services, 1) },
  { id: 'reminder-sitter', name: 'Gig tomorrow', to: 'Sitter', email: emails.createVisitReminderContractorEmail(visit, client, sitter, services, 1) },
  { id: 'confirm', name: 'Please confirm the visit', to: 'Pet owner', email: emails.createCompletionReminderEmail(visit, client, sitter, services, confirmPath, 1) },
  { id: 'confirm-last', name: 'Last reminder to confirm', to: 'Pet owner', email: emails.createCompletionReminderEmail(visit, client, sitter, services, confirmPath, 2) },
  { id: 'receipt', name: 'Receipt', to: 'Pet owner', email: emails.createBookingCompletedClientEmail(visit, client, sitter, services) },
  { id: 'paid', name: 'Payment released', to: 'Sitter', email: emails.createPaymentReleasedContractorEmail(visit, client, sitter, services) },
  { id: 'payment-failed', name: 'Payment failed', to: 'Pet owner', email: emails.createPaymentFailureEmail(visit, client, sitter, services, 'expired_card') },
  { id: 'message', name: 'New message', to: 'Pet owner', email: emails.createNewMessageEmail(message, client.name, sitter.name) },
  { id: 'applied', name: 'Application received', to: 'Applicant', email: emails.createApplicationReceivedEmail(applicant) },
  { id: 'applied-team', name: 'New application', to: 'Your team', email: emails.createNewApplicationTeamEmail(applicant) },
  { id: 'application-approved', name: 'Application approved', to: 'Applicant', email: emails.createApplicationApprovedEmail(applicant) },
  { id: 'application-declined', name: 'Application declined', to: 'Applicant', email: emails.createApplicationDeclinedEmail(applicant) },
  { id: 'contact-team', name: 'Contact form', to: 'Your team', email: emails.createContactCompanyEmail(contact) },
  { id: 'contact-reply', name: 'Contact form reply', to: 'Anyone who writes in', email: emails.createContactReplyEmail(contact) },
]
