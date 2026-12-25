// Made-up people, pets and bookings. Nothing here comes from the live database.
import { USERS, type Persona } from './persona'

const DAY = 86_400_000
const iso = (daysFromNow: number, hour = 14) => {
  const d = new Date(Date.now() + daysFromNow * DAY)
  d.setUTCHours(hour, 0, 0, 0)
  return d.toISOString()
}
const at = (daysFromNow: number) => ({ __ts: Date.now() + daysFromNow * DAY })

export const SERVICES = [
  ['drop_in', 'Drop In', 'A quick visit with one meal, one walk and medication if needed.', 30],
  ['dog_walk', 'Dog Walks', '30 minute walk for one dog.', 30],
  ['overnight', 'Overnight Stays', 'Your sitter spends the night with your pets.', 720],
  ['boarding', 'Pet Boarding', 'Your pet stays in the home of your care provider.', 1440],
  ['bath', 'Baths', 'Basic shampoo and condition. Owners provide the supplies.', 45],
  ['nail_trim', 'Nail Trims for Dogs and Cats', 'Trimming nails to a suitable length.', 20],
  ['medication', 'Medication Administration', 'Vet-prescribed oral and subcutaneous medication.', 15],
  ['large_animal', 'Large Animal Pet Care', 'Care for horses, cows and other large animals.', 60],
  ['exotic', 'Exotic Animal Care', 'Care for pets other than dogs and cats.', 30],
] as const

const PETS = [
  { id: 'pet_biscuit', name: 'Biscuit', age: 4, animalType: 'Dog', breed: 'Beagle mix', weight: '28 lb', food: 'Dry food, 1 cup', foodSchedule: '8am and 6pm' },
  { id: 'pet_mochi', name: 'Mochi', age: 2, animalType: 'Cat', breed: 'Tabby', weight: '9 lb', needToKnow: 'Hides under the bed at first.' },
]

export function seed(persona: Persona): Record<string, any> {
  const docs: Record<string, any> = {}
  const client = USERS.client
  const sitter = USERS.contractor

  for (const [id, name, description, durationMinutes] of SERVICES) {
    docs[`platform_services/${id}`] = { name, description, durationMinutes }
  }

  if (persona.client !== 'new') {
    const ready = persona.client === 'ready'
    docs[`clients/${client.id}`] = {
      id: client.id, name: 'Alex Morgan', email: client.email, phone: '555-0101',
      address: '4 Sample Street', city: 'Gainesville', state: 'FL', postalCode: '32601', country: 'USA',
      avatar: '/logo.png', pets: ready ? PETS : [], paymentMethods: [], bookingHistory: [],
      ...(ready ? { stripeCustomerId: 'cus_demo_client', stripeCustomerMode: 'test' } : {}),
    }
    if (ready) {
      for (const pet of PETS) docs[`clients/${client.id}/pets/${pet.id}`] = pet
    }
  }
  docs['demo_stripe/customers/cus_demo_client'] = {
    id: 'cus_demo_client', email: client.email, metadata: { clerkUserId: client.id }, invoice_settings: {},
  }
  if (persona.client === 'ready') {
    docs['demo_stripe/cards/pm_demo_card'] = {
      id: 'pm_demo_card', customer: 'cus_demo_client', card: { brand: 'visa', last4: '4242', exp_month: 12, exp_year: 2030 },
    }
  }

  // A second approved sitter, so the list is not a list of one.
  docs['contractors/demo_sitter_2'] = {
    ...contractor('demo_sitter_2', 'Jordan Lee', 'jordan@example.com', 'approved', 'acct_demo_2'),
    bio: 'Weekend and overnight sitter. No reviews yet. (Made-up profile.)',
    ratings: [],
  }
  docs['contractors/demo_sitter_2/serviceOfferings/drop_in'] = offering('demo_sitter_2', 'drop_in', 2200, 'one_time')
  docs['contractors/demo_sitter_2/serviceOfferings/overnight'] = offering('demo_sitter_2', 'overnight', 7000, 'daily')
  docs['demo_stripe/accounts/acct_demo_2'] = account('acct_demo_2', 'demo_sitter_2', true)

  // An evening gig that was accepted before the day fix, so its calendar block
  // sits a day late. Admin Tools finds and moves it.
  docs['clients/demo_client_2'] = {
    id: 'demo_client_2', name: 'Casey Wells', email: 'casey@example.com', phone: '555-0104', address: '9 Sample Street',
    city: 'Gainesville', state: 'FL', postalCode: '32601', country: 'USA', avatar: '/logo.png', pets: [], paymentMethods: [], bookingHistory: [],
  }
  const evening = { startDate: iso(6, 1), endDate: iso(6, 2), time: { startTime: '20:00', endTime: '21:00' } }
  docs['bookings/demo_evening'] = {
    id: 'demo_evening', clientId: 'demo_client_2', contractorId: 'demo_sitter_2', contractorName: 'Jordan Lee', contractorPhone: '555-0102',
    petIds: [], services: [{ serviceId: 'drop_in', paymentType: 'one_time', price: 2200, name: 'Drop In' }], serviceType: 'drop_in',
    ...evening, numberOfDays: 1, status: 'approved', paymentStatus: 'pending', paymentAmount: 23.98, baseServiceAmount: 22,
    platformFee: 1.1, stripeFee: 0.88, createdAt: iso(-3), updatedAt: iso(-2),
  }
  docs['contractors/demo_sitter_2'].availability = {
    availableSlots: [], unavailableDates: [],
    dailyAvailability: [{ date: evening.startDate.slice(0, 10), isFullyUnavailable: false, unavailableSlots: [evening.time] }],
  }

  const stage = persona.contractor
  if (stage !== 'new') {
    const approved = stage !== 'applied'
    docs['contractorApplications/app_demo_contractor'] = application(sitter.id, 'Sam', 'Rivera', sitter.email, approved ? 'approved' : 'pending', at(-20))
    if (approved) {
      docs[`contractors/${sitter.id}`] = contractor(sitter.id, 'Sam Rivera', sitter.email, 'approved', stage === 'ready' ? 'acct_demo_contractor' : undefined)
    }
    if (stage === 'ready') {
      for (const [id, price, type] of [['drop_in', 2000, 'one_time'], ['dog_walk', 1800, 'one_time'], ['overnight', 6500, 'daily'], ['boarding', 5500, 'daily'], ['bath', 3000, 'one_time']] as const) {
        docs[`contractors/${sitter.id}/serviceOfferings/${id}`] = offering(sitter.id, id, price, type)
      }
      docs['demo_stripe/accounts/acct_demo_contractor'] = account('acct_demo_contractor', sitter.id, true)
    }
  }
  docs['contractorApplications/app_demo_waiting'] = application('demo_applicant', 'Taylor', 'Brooks', 'taylor@example.com', 'pending', at(-2))

  // One earlier visit, for an established pet owner.
  if (persona.client === 'ready') {
    docs['bookings/demo_past'] = {
      id: 'demo_past', clientId: client.id, contractorId: sitter.id, contractorName: 'Sam Rivera', contractorPhone: '555-0102',
      petIds: ['pet_biscuit'], services: [{ serviceId: 'drop_in', paymentType: 'one_time', price: 2000, name: 'Drop In' }],
      serviceType: 'drop_in', startDate: iso(-9, 13), endDate: iso(-9, 14), numberOfDays: 1, time: { startTime: '09:00', endTime: '10:00' },
      status: 'completed', paymentStatus: 'paid', clientCompleted: true, contractorCompleted: true,
      paymentAmount: 21.88, baseServiceAmount: 20, platformFee: 1, stripeFee: 0.88, netPayout: 20,
      paymentIntentId: 'pi_demo_past', createdAt: iso(-12), updatedAt: iso(-9),
    }
    docs['demo_stripe/intents/pi_demo_past'] = {
      id: 'pi_demo_past', amount: 2188, currency: 'usd', customer: 'cus_demo_client', status: 'succeeded',
      created: Math.floor((Date.now() - 12 * DAY) / 1000), metadata: {}, transfer_data: { destination: 'acct_demo_contractor', amount: 2000 },
    }
  }
  // Two accepted visits for the sitter: one under way, so Mark Complete can be
  // tried, and an overnight stay still to come, billed per night.
  if (persona.client === 'ready' && persona.contractor === 'ready') {
    const accepted = (id: string, rest: Record<string, unknown>, cents: number, base: number) => {
      docs[`bookings/${id}`] = {
        id, clientId: client.id, contractorId: sitter.id, contractorName: 'Sam Rivera', contractorPhone: '555-0102',
        petIds: ['pet_biscuit'], status: 'approved', paymentStatus: 'pending', paymentAmount: cents / 100,
        baseServiceAmount: base / 100, paymentIntentId: `pi_${id}`, createdAt: iso(-3), updatedAt: iso(-2), ...rest,
      }
      docs[`demo_stripe/intents/pi_${id}`] = {
        id: `pi_${id}`, amount: cents, currency: 'usd', customer: 'cus_demo_client', status: 'requires_capture',
        created: Math.floor((Date.now() - 3 * DAY) / 1000), metadata: {}, transfer_data: { destination: 'acct_demo_contractor', amount: base },
      }
    }
    accepted('demo_started', {
      services: [{ serviceId: 'drop_in', paymentType: 'one_time', price: 2000, name: 'Drop In' }], serviceType: 'drop_in',
      startDate: iso(-1, 14), endDate: iso(0, 15), numberOfDays: 2, time: { startTime: '09:00', endTime: '10:00' },
      platformFee: 1, stripeFee: 0.88,
    }, 2188, 2000)
    accepted('demo_overnight', {
      services: [{ serviceId: 'overnight', paymentType: 'daily', unit: 'night', price: 6500, name: 'Overnight Stays' }], serviceType: 'overnight',
      startDate: iso(11, 23), endDate: iso(13, 13), numberOfDays: 3, time: { startTime: '18:00', endTime: '08:00' },
      platformFee: 6.5, stripeFee: 4.07,
    }, 14057, 13000)
  }
  docs['coupons/demo_coupon'] = {
    id: 'demo_coupon', code: 'DEMO10', name: '10% off', type: 'percentage', value: 10, isActive: true, usageCount: 0,
    contractorId: sitter.id, createdAt: iso(-30), updatedAt: iso(-30), createdBy: USERS.admin.id,
  }
  docs[`admins/${USERS.admin.id}`] = { isAdmin: true, permissions: ['all'] }
  return docs
}

function contractor(id: string, name: string, email: string, status: string, stripeAccountId?: string) {
  return {
    id, name, email, phone: '555-0102', address: '12 Demo Lane', city: 'Gainesville', state: 'FL', postalCode: '32601',
    profileImage: '/logo.png', bio: 'Vet tech who loves nervous dogs and bossy cats. (Made-up profile.)',
    veterinarySkills: ['Medication administration'], experience: '4 years in a clinic', certifications: ['CVT'],
    references: [], education: 'AS Veterinary Technology', drivingRange: '20', locationLat: 29.6516, locationLng: -82.3248,
    availability: { availableSlots: [], unavailableDates: [], dailyAvailability: [] }, paymentInfo: [], workHistory: [],
    ratings: [{ bookingId: 'demo_past', clientId: USERS.client.id, rating: 5, comment: 'Biscuit was thrilled. (Made-up review.)', date: iso(-8) }],
    application: { status, submittedAt: iso(-20), reviewedAt: iso(-18) },
    ...(stripeAccountId ? { stripeAccountId, stripeAccountMode: 'test' } : {}),
  }
}

const offering = (contractorUid: string, serviceId: string, price: number, paymentType: string) => ({
  serviceId, contractorUid, price, paymentType,
})

const account = (id: string, clerkUserId: string, done: boolean) => ({
  id, metadata: { clerkUserId }, details_submitted: done, payouts_enabled: done, charges_enabled: done,
  external_accounts: { data: done ? [{ object: 'bank_account', bank_name: 'Demo Bank', last4: '6789' }] : [] },
  requirements: { currently_due: [], eventually_due: [], pending_verification: [] },
})

function application(userId: string, firstName: string, lastName: string, email: string, status: string, createdAt: unknown) {
  return {
    userId, firstName, lastName, name: `${firstName} ${lastName}`, email, phone: '555-0103', address: '8 Made-Up Road',
    city: 'Gainesville', state: 'FL', postalCode: '32601', country: 'USA', headline: 'Pet care (made-up application)',
    experience: [{ employer: 'Demo Animal Clinic', title: 'Vet tech', description: 'Looked after dogs and cats', skills: [] }],
    education: [{ school: 'Demo College', degree: 'AS', fieldOfStudy: 'Vet tech' }],
    certifications: [{ name: 'CVT' }], references: [{ name: 'Made-up Reference', relationship: 'Supervisor' }],
    drivingRange: { maxDistance: '20', willTravelOutside: 'no' }, w9Url: '/logo.png', screeningAnswers: {},
    screeningScore: null, status, createdAt,
  }
}
