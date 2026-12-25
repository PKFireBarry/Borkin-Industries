import { db } from '../../firebase'
import { collection, query, where, getDocs } from 'firebase/firestore'
import type { Booking } from '@/types/booking'
import type { TimeSlot } from '@/types/contractor'
import { bookingBlocks, overlapping } from '@/lib/booking/calendar'
import { api, currentUid, inBrowser } from './browser'

export interface BookingConflict {
  bookingId: string
  conflictDate: string
  conflictTime: TimeSlot
  clientName?: string
  services: string[]
}

/** Confirmed bookings only. Another person's calendar comes from the server, without names. */
export async function confirmedBookings(contractorId: string): Promise<Booking[]> {
  if (inBrowser() && currentUid() !== contractorId) {
    const busy = await api<Booking[]>(`/api/contractors/${encodeURIComponent(contractorId)}/busy`)
    return busy.filter(b => b.status === 'approved' || b.status === 'completed')
  }
  const q = query(
    collection(db, 'bookings'),
    where('contractorId', '==', contractorId),
    where('status', 'in', ['approved', 'completed'])
  )
  const snapshot = await getDocs(q)
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking))
}

const serviceNames = (booking: Booking) =>
  booking.services?.map(s => s.name || s.serviceId) || [booking.serviceType || 'Unknown Service']

/** Check if a new booking conflicts with existing bookings */
export async function checkBookingConflicts(
  contractorId: string,
  startDate: string,
  endDate: string,
  timeSlot?: TimeSlot,
  excludeBookingId?: string
): Promise<BookingConflict[]> {
  const wanted = bookingBlocks({ startDate, endDate, time: timeSlot })
  return (await confirmedBookings(contractorId))
    .filter(booking => booking.id !== excludeBookingId)
    .flatMap(booking =>
      overlapping(wanted, bookingBlocks(booking)).map(({ date, slot }) => ({
        bookingId: booking.id,
        conflictDate: date,
        conflictTime: slot || { startTime: '00:00', endTime: '23:59' },
        services: serviceNames(booking),
      }))
    )
}

/** The sitter's bookings on one day, each with only that day's hours. */
export async function getContractorDay(contractorId: string, date: string): Promise<Booking[]> {
  return (await confirmedBookings(contractorId)).flatMap(booking =>
    bookingBlocks(booking)
      .filter(block => block.date === date)
      .map(({ slot }) => ({ ...booking, time: slot || undefined }))
  )
}

/**
 * Validate a booking request against existing bookings and contractor availability
 */
export async function validateBookingRequest(
  contractorId: string,
  startDate: string,
  endDate: string,
  timeSlot?: TimeSlot,
  excludeBookingId?: string
): Promise<{
  isValid: boolean
  conflicts: BookingConflict[]
  message?: string
}> {
  try {
    const conflicts = await checkBookingConflicts(
      contractorId,
      startDate,
      endDate,
      timeSlot,
      excludeBookingId
    )
    
    if (conflicts.length > 0) {
      const conflictDates = [...new Set(conflicts.map(c => c.conflictDate))].join(', ')
      return {
        isValid: false,
        conflicts,
        message: `Booking conflicts with existing bookings on: ${conflictDates}`
      }
    }
    
    return {
      isValid: true,
      conflicts: []
    }
  } catch (error) {
    console.error('Error validating booking request:', error)
    return {
      isValid: false,
      conflicts: [],
      message: 'Failed to validate booking request'
    }
  }
}