import { db } from '../../firebase'
import { collection, getDocs, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, serverTimestamp, arrayUnion, arrayRemove } from 'firebase/firestore'
import type { Contractor } from '@/types/contractor'
import type { ContractorServiceOffering } from '@/types/service'
import { getRandomQuestions } from '@/lib/screening/questions'
import { api, currentUid, inBrowser } from '@/lib/firebase/browser'
import { confirmedBookings } from '@/lib/firebase/booking-conflicts'
import { withBooking, withoutBooking, type Dates } from '@/lib/booking/calendar'

export async function getAllContractors(): Promise<Contractor[]> {
  if (inBrowser()) return api<Contractor[]>('/api/contractors')
  const contractorsRef = collection(db, 'contractors')
  const snapshot = await getDocs(contractorsRef)
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Contractor))
}

/** Puts an accepted booking on the sitter's calendar, on the days it falls in New York. */
export async function addBookingToCalendar(contractorId: string, booking: Dates): Promise<void> {
  const ref = doc(db, 'contractors', contractorId)
  const snap = await getDoc(ref)
  if (!snap.exists()) throw new Error(`Contractor ${contractorId} not found`)
  const next = withBooking((snap.data() as Contractor).availability, booking)
  await updateDoc(ref, {
    'availability.unavailableDates': next.unavailableDates,
    'availability.dailyAvailability': next.dailyAvailability,
    updatedAt: serverTimestamp(),
  })
}

/** Takes a cancelled or moved booking off the sitter's calendar. */
export async function removeBookingFromCalendar(contractorId: string, booking: Dates & { id: string }): Promise<void> {
  const ref = doc(db, 'contractors', contractorId)
  const [snap, accepted] = await Promise.all([getDoc(ref), confirmedBookings(contractorId)])
  if (!snap.exists()) throw new Error(`Contractor ${contractorId} not found`)
  const next = withoutBooking((snap.data() as Contractor).availability, booking, accepted.filter((b) => b.id !== booking.id))
  await updateDoc(ref, {
    'availability.unavailableDates': next.unavailableDates,
    'availability.dailyAvailability': next.dailyAvailability,
    updatedAt: serverTimestamp(),
  })
}

export async function getApprovedContractors(): Promise<Contractor[]> {
  const contractorsRef = collection(db, 'contractors')
  const snapshot = await getDocs(contractorsRef)
  const allContractors = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Contractor))

  return allContractors.filter(contractor => contractor.application?.status === 'approved')
}

export async function getContractorProfile(userId: string): Promise<Contractor | null> {
  if (inBrowser() && currentUid() !== userId) {
    return api<Contractor | null>(`/api/contractors/${encodeURIComponent(userId)}`)
  }
  const contractorRef = doc(db, 'contractors', userId)
  const snapshot = await getDoc(contractorRef)
  if (!snapshot.exists()) return null
  return { id: snapshot.id, ...snapshot.data() } as Contractor
}

export async function getContractorServiceOfferings(contractorId: string): Promise<ContractorServiceOffering[]> {
  const offeringsColRef = collection(db, "contractors", contractorId, "serviceOfferings")
  try {
    const snapshot = await getDocs(offeringsColRef)
    return snapshot.docs.map(docSnap => ({
      serviceId: docSnap.id,
      contractorUid: contractorId,
      price: docSnap.data().price,
      ...docSnap.data()
    } as ContractorServiceOffering))
  } catch (error) {
    console.error(`Error fetching service offerings for contractor ${contractorId}:`, error)
    return []
  }
}

export async function updateContractorProfile(userId: string, data: Partial<Contractor>): Promise<void> {
  try {
    const contractorRef = doc(db, 'contractors', userId);
    // Create a new object without serviceOfferings to avoid TypeScript error
    const { serviceOfferings, ...updateData } = data as Partial<Contractor> & { serviceOfferings?: any };

    // Check if contractor exists first
    const docSnap = await getDoc(contractorRef);
    if (!docSnap.exists()) {
      // Create a new contractor document if it doesn't exist
      await setDoc(contractorRef, {
        id: userId,
        ...updateData,
        createdAt: serverTimestamp(),
      });
    } else {
      // Update existing contractor document
      await setDoc(contractorRef, {
        ...updateData,
        updatedAt: serverTimestamp(),
      }, { merge: true });
    }
  } catch (error) {
    console.error('Error updating contractor profile:', error);
    throw new Error('Failed to update contractor profile');
  }
}

export async function getAllContractorApplications() {
  const appsRef = collection(db, 'contractorApplications')
  const snapshot = await getDocs(appsRef)
  return snapshot.docs.map(doc => {
    const data = doc.data()
    return {
      id: doc.id,
      ...data,
      createdAt: data.createdAt ? (data.createdAt.toDate ? data.createdAt.toDate() : data.createdAt) : null,
    }
  })
}

export async function getContractorApplicationStatus(applicationId: string): Promise<string | undefined> {
  return (await getDoc(doc(db, 'contractorApplications', applicationId))).data()?.status
}

export async function updateContractorApplicationStatus(applicationId: string, status: string) {
  const appRef = doc(db, 'contractorApplications', applicationId)
  await updateDoc(appRef, { status })
}

export async function updateContractorApplicationScreeningScore(
  applicationId: string,
  score: number,
  gradedByEmail: string
): Promise<void> {
  const appRef = doc(db, 'contractorApplications', applicationId)
  await updateDoc(appRef, {
    screeningScore: score,
    gradedAt: serverTimestamp(),
    gradedByEmail,
  })
}

export async function createTestContractorApplication(): Promise<string> {
  const assignedQuestions = getRandomQuestions()
  const docRef = await addDoc(collection(db, 'contractorApplications'), {
    firstName: 'Test',
    lastName: 'Applicant',
    name: 'Test Applicant',
    email: 'test-applicant@example.com',
    phone: '555-0100',
    city: 'Tampa',
    state: 'FL',
    postalCode: '33601',
    country: 'USA',
    address: '123 Test St',
    experience: [],
    education: [],
    certifications: [],
    references: [],
    drivingRange: { maxDistance: '25', willTravelOutside: 'no' },
    w9Url: '',
    assignedQuestionIds: assignedQuestions.map((q) => q.id),
    screeningAnswers: Object.fromEntries(
      assignedQuestions.map((q) => [q.id, 'Sample answer for testing — no real applicant data.'])
    ),
    status: 'pending',
    createdAt: serverTimestamp(),
    userId: `test-${Date.now()}`,
    screeningScore: null,
    gradedAt: null,
    gradedByEmail: null,
    isTestData: true,
  })
  return docRef.id
}

export async function deleteContractorApplication(applicationId: string): Promise<void> {
  await deleteDoc(doc(db, 'contractorApplications', applicationId))
}

export async function removeContractor(contractorId: string): Promise<void> {
  const contractorRef = doc(db, 'contractors', contractorId)
  await deleteDoc(contractorRef)
}

// Ban a contractor (add to banned_contractors collection)
export async function addBannedContractor({ userId, email, reason, bannedByEmail }: { userId: string, email: string, reason?: string, bannedByEmail?: string }) {
  const bannedRef = doc(collection(db, 'banned_contractors'), userId)
  await setDoc(bannedRef, { userId, email, reason, bannedAt: new Date().toISOString(), bannedByEmail })
}

// Check if a contractor is banned
export async function isBannedContractor(userId: string): Promise<boolean> {
  const bannedRef = doc(collection(db, 'banned_contractors'), userId)
  const snap = await getDoc(bannedRef)
  return snap.exists()
}

// Allow a banned contractor to reapply (remove from banned_contractors)
export async function allowReapplication(userId: string): Promise<void> {
  const bannedRef = doc(collection(db, 'banned_contractors'), userId)
  await deleteDoc(bannedRef)
}

// Set contractor application status to 'pending' (for reapplication)
export async function setContractorApplicationPending(userId: string): Promise<void> {
  const contractorRef = doc(db, 'contractors', userId)
  await setDoc(contractorRef, { application: { status: 'pending' } }, { merge: true })
}

export async function saveContractorFeedback(
  contractorId: string,
  bookingId: string,
  feedbackComment: string
): Promise<void> {
  // Ratings can only be written by the server, so nobody can add their own stars.
  if (inBrowser()) {
    await api('/api/reviews/feedback', { bookingId, comment: feedbackComment })
    return
  }
  const contractorRef = doc(db, 'contractors', contractorId)
  const contractorSnap = await getDoc(contractorRef)

  if (!contractorSnap.exists()) {
    throw new Error('Contractor not found')
  }

  const contractorData = contractorSnap.data()
  const ratings = contractorData.ratings || []

  // Find the specific rating to update
  const ratingIndex = ratings.findIndex((r: any) => r.bookingId === bookingId)
  if (ratingIndex === -1) {
    throw new Error('Review not found')
  }

  const rating = ratings[ratingIndex]

  // Check if feedback already exists
  if (rating.contractorFeedback) {
    throw new Error('Feedback has already been provided for this review')
  }

  // Create updated rating with feedback
  const updatedRating = {
    ...rating,
    contractorFeedback: {
      comment: feedbackComment,
      date: new Date().toISOString()
    }
  }

  // Remove old rating and add updated one
  await updateDoc(contractorRef, {
    ratings: arrayRemove(rating)
  })

  await updateDoc(contractorRef, {
    ratings: arrayUnion(updatedRating)
  })
} 
