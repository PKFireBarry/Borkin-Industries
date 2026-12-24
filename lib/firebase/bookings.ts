import { db } from '../../firebase'
import { collection, query, where, getDocs, doc, setDoc, getDoc, updateDoc, arrayUnion } from 'firebase/firestore'
import type { Booking } from '@/types/booking'
import type { Contractor, DayAvailability, TimeSlot } from '@/types/contractor'
import type { ContractorServiceOffering } from '@/types/service'
import { getAllPlatformServices } from './services'
import { 
  addGigDatesToContractorCalendar, 
  removeGigDatesFromContractorCalendar,
  addGigTimeToContractorCalendar,
  removeGigTimeFromContractorCalendar,
} from './contractors'
import { calculatePlatformFee, calculateStripeFee } from '@/lib/utils'
import { api, currentUid, inBrowser } from './browser'
import { validateBookingRequest } from './booking-conflicts'
import { bookingDays } from '@/lib/booking/pricing'

// Helper function to calculate the number of days
function calculateNumberOfDays(startDateISO: string, endDateISO: string): number {
  const days = bookingDays(startDateISO, endDateISO)
  if (!days) throw new Error("End date cannot be before start date.")
  return days
}

// Fetch the service offering and calculate the amount
async function calculatePaymentAmount(contractorId: string, serviceId: string, numberOfDays: number): Promise<{amount: number, paymentType: 'one_time' | 'daily'}> {
  const serviceOfferingPath = `contractors/${contractorId}/serviceOfferings/${serviceId}`;
  const serviceOfferingRef = doc(db, serviceOfferingPath);
  
  try {
    const serviceOfferingSnap = await getDoc(serviceOfferingRef);
    if (serviceOfferingSnap.exists()) {
      const offeringData = serviceOfferingSnap.data() as ContractorServiceOffering;
      if (typeof offeringData.price === 'number' && offeringData.price > 0) {
        const paymentType = offeringData.paymentType || 'daily';
        
        // If it's a one-time fee, ignore numberOfDays
        const amount = paymentType === 'one_time' 
          ? offeringData.price 
          : offeringData.price * numberOfDays;
          
        return { amount, paymentType };
      } else {
        console.error(`Invalid price for service offering: ${serviceOfferingPath}`, offeringData);
        throw new Error(`Invalid price configured for service ID: ${serviceId}`);
      }
    } else {
      console.error(`Service offering not found at path: ${serviceOfferingPath}`);
      throw new Error(`Service offering with ID ${serviceId} not found for contractor ${contractorId}.`);
    }
  } catch (error) {
    console.error(`Error fetching service offering ${serviceOfferingPath}:`, error);
    throw new Error(`Could not fetch service details for ID: ${serviceId}.`);
  }
}

// Service information including payment type, price, etc.
interface BookingService {
  serviceId: string;
  paymentType: 'one_time' | 'daily';
  price: number; // in cents
  name?: string;
}

export async function getBookingsForClient(clientId: string): Promise<Booking[]> {
  const bookingsRef = collection(db, 'bookings')
  const q = query(bookingsRef, where('clientId', '==', clientId))
  const snapshot = await getDocs(q)
  const bookings = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking))
  
  // Enhance bookings with service names if missing
  try {
    const platformServices = await getAllPlatformServices()
    const serviceNameMap = new Map(platformServices.map(s => [s.id, s.name]))
    
    return bookings.map(booking => ({
      ...booking,
      services: booking.services?.map(service => ({
        ...service,
        name: service.name || serviceNameMap.get(service.serviceId) || service.serviceId
      })) || []
    }))
  } catch (error) {
    console.warn('Failed to enhance bookings with service names:', error)
    return bookings
  }
}



// Fields determined INTERNALLY by addBooking: 
// id, numberOfDays, paymentAmount, platformFee, paymentIntentId, paymentClientSecret, status, paymentStatus, createdAt, updatedAt
// Thus, they should be OMITTED from the input `data` type definition where `Booking` is used.
// `date` is the old field, replaced by startDate/endDate, so it's also omitted.
// `serviceType` in Booking will be populated by `serviceId` from input.
// `paymentMethodId` is optional in Booking, can be in input `data` or fetched.
// `review` is optional in Booking and not part of initial booking creation data.
// `notes` (if it were a field) would be an example of an optional field passed in data.

interface AddBookingDataInput extends Omit<Booking, 
  'id' | 'numberOfDays' | 'paymentAmount' | 'platformFee' | 'paymentIntentId' | 
  'paymentClientSecret' | 'status' | 'paymentStatus' | 'createdAt' | 'updatedAt'> {
  stripeCustomerId: string;
  totalAmount?: number; // Optional pre-calculated total amount in cents (what client pays)
  baseServiceAmount?: number; // Base service amount in cents (what contractor receives)
  time?: {
    startTime: string;
    endTime: string;
  };
  // Coupon fields
  couponCode?: string;
  couponDiscount?: number; // Amount saved in currency
  originalPrice?: number; // Original price before coupon
}

export async function addBooking(data: AddBookingDataInput): Promise<string> {
  let paymentMethodId: string | undefined = data.paymentMethodId;
  if (!paymentMethodId) {
    try {
      const res = await fetch('/api/stripe/list-payment-methods', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId: data.stripeCustomerId }),
      });
      if (res.ok) {
        const { paymentMethods } = await res.json();
        const defaultCard = paymentMethods.find((pm: any) => pm.isDefault) || paymentMethods[0];
        if (defaultCard) paymentMethodId = defaultCard.id;
      }
    } catch (err) {
      console.warn("Could not fetch default payment method:", err);
    }
  }

  const numberOfDays = calculateNumberOfDays(data.startDate, data.endDate);
  if (numberOfDays <= 0) {
    throw new Error("Booking must be for at least one day.");
  }

  // Calculate payment amounts - new fee structure where client pays fees
  let paymentAmountInCents = 0; // Total amount client pays (including fees)
  let baseServiceAmountInCents = 0; // Base service amount contractor receives
  
  if (data.totalAmount && data.baseServiceAmount) {
    // Use pre-calculated amounts if provided (new fee structure)
    paymentAmountInCents = data.totalAmount;
    baseServiceAmountInCents = data.baseServiceAmount;
  } else if (data.totalAmount) {
    // Legacy: totalAmount provided without baseServiceAmount
    paymentAmountInCents = data.totalAmount;
    baseServiceAmountInCents = data.totalAmount; // Fallback for backward compatibility
  } else if (data.services && data.services.length > 0) {
    // Calculate base service amount from services array
    data.services.forEach(service => {
      if (service.paymentType === 'one_time') {
        baseServiceAmountInCents += service.price;
      } else { // daily
        baseServiceAmountInCents += service.price * numberOfDays;
      }
    });
    
    // Calculate total amount client pays (base + platform fee + stripe fee)
    const platformFeeInCents = calculatePlatformFee(baseServiceAmountInCents);
    const estimatedStripeFeeInCents = calculateStripeFee(baseServiceAmountInCents);
    paymentAmountInCents = baseServiceAmountInCents + platformFeeInCents + estimatedStripeFeeInCents;
  } else if (data.serviceType) {
    // Legacy support for single service
    const contractorId = data.contractorId;
    const serviceId = data.serviceType;
    
    try {
      const serviceOfferingRef = doc(db, `contractors/${contractorId}/serviceOfferings/${serviceId}`);
      const serviceSnap = await getDoc(serviceOfferingRef);
      
      if (serviceSnap.exists()) {
        const offeringData = serviceSnap.data() as ContractorServiceOffering;
        const paymentType = offeringData.paymentType || 'daily';
        
        if (paymentType === 'one_time') {
          baseServiceAmountInCents = offeringData.price;
        } else {
          baseServiceAmountInCents = offeringData.price * numberOfDays;
        }
        
        // Calculate total amount client pays
        const platformFeeInCents = calculatePlatformFee(baseServiceAmountInCents);
        const estimatedStripeFeeInCents = calculateStripeFee(baseServiceAmountInCents);
        paymentAmountInCents = baseServiceAmountInCents + platformFeeInCents + estimatedStripeFeeInCents;
      } else {
        throw new Error(`Service offering not found: ${serviceId}`);
      }
    } catch (error) {
      console.error("Error calculating payment amount:", error);
      throw new Error("Failed to calculate payment amount from service offering.");
    }
  } else {
    throw new Error("No services specified for booking.");
  }
  
  if (paymentAmountInCents <= 0 || baseServiceAmountInCents <= 0) {
    throw new Error("Calculated payment amounts are invalid.");
  }

  // Validate booking against existing bookings and contractor availability
  const timeSlot = data.time ? { startTime: data.time.startTime, endTime: data.time.endTime } : undefined;
  const validationResult = await validateBookingRequest(
    data.contractorId,
    data.startDate,
    data.endDate,
    timeSlot
  );

  if (!validationResult.isValid) {
    throw new Error(validationResult.message || 'Booking conflicts with existing bookings');
  }

  try {
    const recentCutoff = new Date(Date.now() - 60_000).toISOString()
    const dupQuery = query(
      collection(db, 'bookings'),
      where('clientId', '==', data.clientId),
      where('contractorId', '==', data.contractorId),
      where('startDate', '==', data.startDate),
      where('endDate', '==', data.endDate),
      where('status', '==', 'pending'),
      where('createdAt', '>=', recentCutoff),
    )
    const dupSnap = await getDocs(dupQuery)
    if (!dupSnap.empty) {
      console.warn('[addBooking] duplicate submission detected, returning existing booking', dupSnap.docs[0].id)
      return dupSnap.docs[0].id
    }
  } catch (error) {
    console.warn('[addBooking] duplicate check failed; continuing without dedup protection', error)
  }

  // Calculate fees for display/tracking purposes
  const platformFeeInCents = calculatePlatformFee(baseServiceAmountInCents);
  const estimatedStripeFeeInCents = calculateStripeFee(baseServiceAmountInCents);

  // The server looks up and verifies the contractor's payout account when it creates the payment.

  const newBookingDocRef = doc(collection(db, 'bookings')); // Create ref to get ID first

  // Create service breakdown for metadata
  const servicesMetadata = data.services?.map(service => ({
    id: service.serviceId,
    type: service.paymentType,
    price: service.price.toString()
  })) || [];

  const stripeMetadata = {
    booking_id: newBookingDocRef.id, 
    client_id: data.clientId,
    contractor_id: data.contractorId,
    num_days: numberOfDays.toString(), // Stripe metadata values must be strings
    total_services: (data.services?.length || 1).toString(),
    services: JSON.stringify(servicesMetadata).slice(0, 500), // Limit metadata length
    ...(data.couponCode && { coupon_code: data.couponCode }),
    ...(data.couponDiscount && { coupon_discount: data.couponDiscount.toString() }),
    ...(data.originalPrice && { original_price: data.originalPrice.toString() })
  };

  // Only the choices go to the server; it works out the price and returns it.
  const chosenServices = data.services?.length ? data.services : [{ serviceId: data.serviceType }]
  const stripePayload: any = {
    currency: 'usd',
    customerId: data.stripeCustomerId,
    contractorId: data.contractorId,
    services: chosenServices.map(service => ({ serviceId: service.serviceId })),
    startDate: data.startDate,
    endDate: data.endDate,
    couponCode: data.couponCode,
    idempotencyKey: `bi_${data.clientId}_${data.contractorId}_${data.startDate}_${data.endDate}_${baseServiceAmountInCents}`,
    metadata: stripeMetadata,
    // The API route /api/stripe/create-payment-intent handles the new fee structure
  };
  if (paymentMethodId) {
    stripePayload.paymentMethodId = paymentMethodId;
  }

  const piResponse = await fetch('/api/stripe/create-payment-intent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(stripePayload),
  });

  if (!piResponse.ok) {
    const errorBody = await piResponse.json();
    console.error("Stripe PaymentIntent creation failed:", errorBody);
    throw new Error(errorBody.error || 'Failed to create payment intent');
  }
  const { id: paymentIntentId, clientSecret: piClientSecret, quote } = await piResponse.json();

  // Set a default serviceType for backward compatibility if multiple services exist
  const serviceType = data.serviceType || (data.services && data.services.length > 0 ? data.services[0].serviceId : null);

  const bookingToSave: Booking = {
    id: newBookingDocRef.id,
    clientId: data.clientId,
    contractorId: data.contractorId,
    contractorName: data.contractorName,
    contractorPhone: data.contractorPhone,
    petIds: data.petIds,
    startDate: data.startDate,
    endDate: data.endDate,
    services: quote.services,
    serviceType: serviceType || "", // Ensure serviceType is never undefined
    numberOfDays: quote.days,
    paymentAmount: quote.total / 100, // Total amount client pays
    baseServiceAmount: quote.base / 100, // Base service amount contractor receives
    platformFee: quote.platformFee / 100,
    stripeFee: quote.stripeFee / 100, // Store estimated Stripe fee
    paymentIntentId,
    paymentClientSecret: piClientSecret,
    status: 'pending',
    paymentStatus: 'pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...(data.paymentType && { paymentType: data.paymentType }), // For backward compatibility
    ...(paymentMethodId && { paymentMethodId }),
    ...(data.time && { time: data.time }), // Add time information if provided
    // Add coupon information if provided
    ...(quote.couponCode && {
      couponCode: quote.couponCode,
      couponDiscount: quote.couponDiscount / 100,
      originalPrice: quote.originalBase / 100,
    }),
  };

  await setDoc(newBookingDocRef, bookingToSave);
  
  // Record coupon usage if coupon was applied
  if (data.couponCode && data.couponDiscount && data.originalPrice) {
    try {
      await api('/api/coupons/redeem', { bookingId: newBookingDocRef.id })
    } catch (error) {
      console.error('Failed to record coupon usage:', error)
    }
  }
  
  try {
    const response = await fetch('/api/notifications/booking-created', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId: newBookingDocRef.id }),
    })
    
    if (!response.ok) {
      console.warn('Failed to send booking creation notification:', await response.text())
    } else {
      console.log('Booking creation notification sent successfully')
    }
  } catch (error) {
    console.error('Failed to send booking creation email notifications:', error)
    // Don't throw error - we don't want email failures to break the booking process
  }
  
  return newBookingDocRef.id;
}

/** An owner cancelling: the server releases the card hold and the sitter's calendar too. */
export async function removeBooking(bookingId: string): Promise<void> {
  await api('/api/bookings/cancel', { bookingId })
}

export async function getGigsForContractor(contractorId: string): Promise<Booking[]> {
  // Someone else's calendar: the server returns the busy times and nothing about who booked.
  if (inBrowser() && currentUid() !== contractorId) {
    return api<Booking[]>(`/api/contractors/${encodeURIComponent(contractorId)}/busy`)
  }
  const bookingsRef = collection(db, 'bookings')
  const q = query(bookingsRef, where('contractorId', '==', contractorId))
  const snapshot = await getDocs(q)
  // The sitter earns the service price. netPayout is only stored once payment is captured,
  // so until then fill it in, or screens fall back to the owner's total with fees.
  const bookings = snapshot.docs.map(doc => {
    const data = { id: doc.id, ...doc.data() } as Booking
    return { ...data, netPayout: data.netPayout ?? data.baseServiceAmount }
  })
  
  // Enhance bookings with service names if missing
  try {
    const platformServices = await getAllPlatformServices()
    const serviceNameMap = new Map(platformServices.map(s => [s.id, s.name]))
    
    return bookings.map(booking => ({
      ...booking,
      services: booking.services?.map(service => ({
        ...service,
        name: service.name || serviceNameMap.get(service.serviceId) || service.serviceId
      })) || []
    }))
  } catch (error) {
    console.warn('Failed to enhance bookings with service names:', error)
    return bookings
  }
}

export async function updateBookingStatus(bookingId: string, status: Booking['status']): Promise<void> {
  const bookingRef = doc(db, 'bookings', bookingId)
  
  // Get booking data first to access contractor and date information
  const bookingSnap = await getDoc(bookingRef)
  if (!bookingSnap.exists()) {
    throw new Error('Booking not found')
  }
  
  const booking = bookingSnap.data() as Booking
  
  // Handle cancellation logic
  if (status === 'cancelled') {
    let paymentStatusToUpdate: Booking['paymentStatus'] = booking.paymentStatus;
    if (booking.paymentIntentId && booking.paymentStatus === 'pending') {
      try {
        const cancelRes = await fetch('/api/stripe/cancel-payment-intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paymentIntentId: booking.paymentIntentId }),
        });
        const cancelData = await cancelRes.json();
        if (cancelRes.ok && cancelData.status === 'canceled') {
          paymentStatusToUpdate = 'cancelled';
        } else {
          console.warn("Stripe PI cancellation failed or status not 'canceled'. Payment status not updated to cancelled.", cancelData);
        }
      } catch(err) {
        console.error("Error cancelling Stripe PI. Payment status not updated to cancelled.", err);
      }
    }
    
    // Remove gig time/dates from contractor's calendar when cancelled
    try {
      if (booking.time) {
        await removeGigTimeFromContractorCalendar(
          booking.contractorId,
          booking.startDate,
          booking.endDate,
          { startTime: booking.time.startTime, endTime: booking.time.endTime }
        )
      } else {
        await removeGigDatesFromContractorCalendar(booking.contractorId, booking.startDate, booking.endDate)
      }
      console.log(`Removed gig dates from contractor ${booking.contractorId}'s calendar for cancelled booking ${bookingId}`)
    } catch (error) {
      console.error('Failed to remove gig dates from contractor calendar:', error)
      // Don't throw error here - we still want to cancel the booking even if calendar update fails
    }
    
    await updateDoc(bookingRef, { status, paymentStatus: paymentStatusToUpdate });
    return;
  }
  
  // Handle approval - add time/dates to contractor's calendar
  if (status === 'approved') {
    try {
      // Validate there is no conflict with contractor's existing availability blocks
      const contractorRef = doc(db, 'contractors', booking.contractorId)
      const contractorSnap = await getDoc(contractorRef)
      if (!contractorSnap.exists()) {
        throw new Error('Contractor not found for approval')
      }
      const contractor = contractorSnap.data() as Contractor
      const availability = contractor.availability || {}
      const unavailableDates: string[] = availability.unavailableDates || []
      const dailyAvailability: DayAvailability[] = availability.dailyAvailability || []

      const start = new Date(booking.startDate)
      const end = new Date(booking.endDate)
      start.setUTCHours(0,0,0,0)
      end.setUTCHours(0,0,0,0)

      const overlaps = (a: TimeSlot, b: TimeSlot) => a.startTime < b.endTime && a.endTime > b.startTime

      // Build date list for validation
      const dates: string[] = []
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        dates.push(d.toISOString().slice(0,10))
      }

      // Check if this is an overnight booking (crosses midnight)
      const isOvernightBooking = booking.time && booking.time.startTime > booking.time.endTime && dates.length > 1

      dates.forEach((iso, index) => {
        // Full-day legacy blocks
        if (unavailableDates.includes(iso)) {
          throw new Error('Contractor is unavailable for one or more selected days')
        }
        const day = dailyAvailability.find(x => x.date === iso)
        if (day?.isFullyUnavailable) {
          throw new Error('Contractor is fully unavailable on one or more selected days')
        }

        if (booking.time && day?.unavailableSlots?.length) {
          let req: TimeSlot

          if (isOvernightBooking) {
            // Handle overnight booking validation with proper time splits
            if (index === 0) {
              // First day: validate startTime to 23:59
              req = { startTime: booking.time.startTime, endTime: "23:59" }
            } else if (index === dates.length - 1) {
              // Last day: validate 00:00 to endTime
              req = { startTime: "00:00", endTime: booking.time.endTime }
            } else {
              // Middle days: check against full day unavailability (already handled above)
              return
            }
          } else {
            // Same-day booking: use original time slot
            req = { startTime: booking.time.startTime, endTime: booking.time.endTime }
          }

          if (day.unavailableSlots.some(s => overlaps(req, s))) {
            throw new Error('Selected time overlaps with contractor unavailability')
          }
        }
      })

      // Add gig time-based block if provided, otherwise full-day
      if (booking.time) {
        await addGigTimeToContractorCalendar(
          booking.contractorId,
          booking.startDate,
          booking.endDate,
          { startTime: booking.time.startTime, endTime: booking.time.endTime }
        )
      } else {
        await addGigDatesToContractorCalendar(booking.contractorId, booking.startDate, booking.endDate)
      }
      console.log(`Added gig dates to contractor ${booking.contractorId}'s calendar for booking ${bookingId}`)
    } catch (error) {
      console.error('Failed to add gig dates to contractor calendar:', error)
      // Don't throw error here - we still want to approve the booking even if calendar update fails
    }
  }
  
  // Update booking status
  await updateDoc(bookingRef, { status });
}

export async function setClientCompleted(bookingId: string, completed: boolean): Promise<void> {
  const bookingRef = doc(db, 'bookings', bookingId)
  await updateDoc(bookingRef, {
    clientCompleted: completed,
    updatedAt: new Date().toISOString(),
  })
}

export async function setContractorCompleted(bookingId: string, completed: boolean, completedAt?: string): Promise<void> {
  if (inBrowser()) {
    await api('/api/bookings/contractor-completed', { bookingId, completed })
    return
  }
  const bookingRef = doc(db, 'bookings', bookingId)
  const timestamp = completedAt || new Date().toISOString()
  await updateDoc(bookingRef, {
    contractorCompleted: completed,
    contractorCompletedAt: completed ? timestamp : null,
    updatedAt: timestamp,
  })
}

export async function saveBookingReview(
  bookingId: string,
  reviewData: { rating: number; comment?: string }, 
  contractorId: string,
  // clientId: string // If needed for contractor review object
): Promise<void> {
  // The server saves it: a client may not write to the contractor's record.
  if (inBrowser()) {
    await api('/api/reviews', { bookingId, rating: reviewData.rating, comment: reviewData.comment })
    return
  }
  const bookingRef = doc(db, 'bookings', bookingId);
  const reviewToSaveOnBooking = {
      ...reviewData,
      createdAt: new Date().toISOString(),
  };
  await updateDoc(bookingRef, { review: reviewToSaveOnBooking });

  const contractorRef = doc(db, 'contractors', contractorId);
  const reviewToSaveOnContractor = {
    ...reviewData,
    bookingId,
    date: new Date().toISOString(), // Use 'date' field as expected by Rating interface
    // clientId, // if you pass clientId to this function
    // userId: clientId // or a generic userId if that's how you identify reviewers
  };
  await updateDoc(contractorRef, { ratings: arrayUnion(reviewToSaveOnContractor) });
}

export async function getAllBookings(): Promise<Booking[]> {
  const bookingsRef = collection(db, 'bookings')
  const snapshot = await getDocs(bookingsRef)
  const bookings = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking))
  
  // Enhance bookings with service names if missing
  try {
    const platformServices = await getAllPlatformServices()
    const serviceNameMap = new Map(platformServices.map(s => [s.id, s.name]))
    
    return bookings.map(booking => ({
      ...booking,
      services: booking.services?.map(service => ({
        ...service,
        name: service.name || serviceNameMap.get(service.serviceId) || service.serviceId
      })) || []
    }))
  } catch (error) {
    console.warn('Failed to enhance bookings with service names:', error)
    return bookings
  }
}

export async function getBookingById(bookingId: string): Promise<Booking | null> {
  const bookingRef = doc(db, 'bookings', bookingId);
  const snapshot = await getDoc(bookingRef);
  if (!snapshot.exists()) {
    console.warn(`[getBookingById] No booking found with ID: ${bookingId}`);
    return null;
  }
  
  const booking = { id: snapshot.id, ...snapshot.data() } as Booking;
  
  // Enhance booking with service names if missing
  try {
    const platformServices = await getAllPlatformServices()
    const serviceNameMap = new Map(platformServices.map(s => [s.id, s.name]))
    
    return {
      ...booking,
      services: booking.services?.map(service => ({
        ...service,
        name: service.name || serviceNameMap.get(service.serviceId) || service.serviceId
      })) || []
    }
  } catch (error) {
    console.warn('Failed to enhance booking with service names:', error)
    return booking
  }
}

/** The price an edit would come to, from the server, without saving it. */
export async function quoteBookingUpdate(input: {
  bookingId: string,
  newServices: BookingService[],
  newStartDate?: string,
  newEndDate?: string,
  couponCode?: string | null,
}): Promise<{ total: number; base: number; originalBase: number; platformFee: number; stripeFee: number; couponDiscount: number; days: number }> {
  const { quote } = await api<{ quote: any }>('/api/bookings/update-services', { ...input, preview: true })
  return quote
}

/**
 * Changes a booking's services or dates. The server checks who is asking,
 * works out the new price and moves the card hold to match.
 */
export async function updateBookingServices({ bookingId, newServices, newStartDate, newEndDate, newEndTime, couponCode }: {
  bookingId: string,
  newServices: BookingService[],
  newStartDate?: string,
  newEndDate?: string,
  newEndTime?: string,
  couponCode?: string | null,
}): Promise<Booking & { paymentRequiresAction?: boolean; paymentClientSecret?: string; statusReverted?: boolean }> {
  return api('/api/bookings/update-services', { bookingId, newServices, newStartDate, newEndDate, newEndTime, couponCode })
}
