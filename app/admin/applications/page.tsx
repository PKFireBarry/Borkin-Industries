import { currentUser } from '@clerk/nextjs/server'
import { isAdmin } from '@/lib/auth/role-helpers'
import { redirect } from 'next/navigation'
import {
  getAllContractorApplications,
  getContractorApplicationStatus,
  updateContractorApplicationStatus,
  updateContractorProfile,
  updateContractorApplicationScreeningScore,
  createTestContractorApplication,
  deleteContractorApplication,
} from '@/lib/firebase/contractors'
import AdminApplicationsClient, { type Application } from './AdminApplicationsClient'
import { ensureServerSession } from '@/lib/firebase/server-session'
import { sendApplicationDecision } from '@/lib/email/notifications'
import { applicantFrom } from '@/lib/notifications/applicant'

// Helper function to serialize Firestore timestamps
function serializeTimestamps(obj: any): any {
  if (obj === null || obj === undefined) return obj
  if (typeof obj !== 'object') return obj
  if (obj instanceof Date) return obj.toISOString()
  
  if (obj.toDate && typeof obj.toDate === 'function') {
    // This is a Firestore Timestamp
    return obj.toDate().toISOString()
  }
  
  if (Array.isArray(obj)) {
    return obj.map(serializeTimestamps)
  }
  
  const serialized: any = {}
  for (const [key, value] of Object.entries(obj)) {
    serialized[key] = serializeTimestamps(value)
  }
  return serialized
}

async function approveContractor(id: string) {
  'use server'
  await ensureServerSession()
  const user = await currentUser()
  if (!user || !isAdmin(user)) redirect('/not-authorized')
  const before = await getContractorApplicationStatus(id)
  await updateContractorApplicationStatus(id, 'approved')
  
  const applicationsData = await getAllContractorApplications()
  const application = applicationsData.find((app: any) => app.id === id) as any
  
  if (application && application.userId) {
    await updateContractorProfile(application.userId, {
      id: application.userId,
      name: application.name || `${application.firstName || ''} ${application.lastName || ''}`.trim(),
      email: application.email || '',
      phone: application.phone || '',
      address: application.address || '',
      application: {
        status: 'approved',
        submittedAt: application.createdAt ? 
          (application.createdAt instanceof Date ? application.createdAt.toISOString() :
           typeof application.createdAt === 'string' ? application.createdAt :
           new Date(application.createdAt.seconds * 1000).toISOString()) : 
          new Date().toISOString(),
        reviewedAt: new Date().toISOString(),
        experience: Array.isArray(application.experience) ? 
          application.experience.map((exp: any) => exp.description || '').join('; ') : '',
        education: Array.isArray(application.education) ? 
          application.education.map((edu: any) => `${edu.degree || ''} in ${edu.fieldOfStudy || ''}`).join('; ') : '',
        address: application.address || '',
        drivingRange: application.drivingRange?.maxDistance || '',
        certifications: Array.isArray(application.certifications) ? 
          application.certifications.map((cert: any) => typeof cert === 'string' ? cert : cert.name || '').filter(Boolean) : [],
        references: Array.isArray(application.references) ?
          application.references.map((ref: any) => `${ref.name || ''} (${ref.relationship || ''})`).filter(Boolean) : [],
        screeningScore: application.screeningScore ?? null
      }
    })
  }
  if (application && before !== 'approved' && !application.isTestData) await sendApplicationDecision(applicantFrom(application), true)
}

async function rejectContractor(id: string) {
  'use server'
  await ensureServerSession()
  const user = await currentUser()
  if (!user || !isAdmin(user)) redirect('/not-authorized')
  const before = await getContractorApplicationStatus(id)
  await updateContractorApplicationStatus(id, 'rejected')
  
  const applicationsData = await getAllContractorApplications()
  const application = applicationsData.find((app: any) => app.id === id) as any
  
  if (application && application.userId) {
    await updateContractorProfile(application.userId, {
      id: application.userId,
      name: application.name || `${application.firstName || ''} ${application.lastName || ''}`.trim(),
      email: application.email || '',
      phone: application.phone || '',
      address: application.address || '',
      application: {
        status: 'rejected',
        submittedAt: application.createdAt ? 
          (application.createdAt instanceof Date ? application.createdAt.toISOString() :
           typeof application.createdAt === 'string' ? application.createdAt :
           new Date(application.createdAt.seconds * 1000).toISOString()) : 
          new Date().toISOString(),
        reviewedAt: new Date().toISOString(),
        experience: Array.isArray(application.experience) ? 
          application.experience.map((exp: any) => exp.description || '').join('; ') : '',
        education: Array.isArray(application.education) ? 
          application.education.map((edu: any) => `${edu.degree || ''} in ${edu.fieldOfStudy || ''}`).join('; ') : '',
        address: application.address || '',
        drivingRange: application.drivingRange?.maxDistance || '',
        certifications: Array.isArray(application.certifications) ? 
          application.certifications.map((cert: any) => typeof cert === 'string' ? cert : cert.name || '').filter(Boolean) : [],
        references: Array.isArray(application.references) ?
          application.references.map((ref: any) => `${ref.name || ''} (${ref.relationship || ''})`).filter(Boolean) : [],
        screeningScore: application.screeningScore ?? null
      }
    })
  }
  if (application && before !== 'rejected' && !application.isTestData) await sendApplicationDecision(applicantFrom(application), false)
}

async function reinstateContractor(id: string) {
  'use server'
  await ensureServerSession()
  const user = await currentUser()
  if (!user || !isAdmin(user)) redirect('/not-authorized')
  await updateContractorApplicationStatus(id, 'pending')
  
  const applicationsData = await getAllContractorApplications()
  const application = applicationsData.find((app: any) => app.id === id) as any
  
  if (application && application.userId) {
    await updateContractorProfile(application.userId, {
      id: application.userId,
      name: application.name || `${application.firstName || ''} ${application.lastName || ''}`.trim(),
      email: application.email || '',
      phone: application.phone || '',
      address: application.address || '',
      application: {
        status: 'pending',
        submittedAt: application.createdAt ? 
          (application.createdAt instanceof Date ? application.createdAt.toISOString() :
           typeof application.createdAt === 'string' ? application.createdAt :
           new Date(application.createdAt.seconds * 1000).toISOString()) : 
          new Date().toISOString(),
        reviewedAt: new Date().toISOString(),
        experience: Array.isArray(application.experience) ? 
          application.experience.map((exp: any) => exp.description || '').join('; ') : '',
        education: Array.isArray(application.education) ? 
          application.education.map((edu: any) => `${edu.degree || ''} in ${edu.fieldOfStudy || ''}`).join('; ') : '',
        address: application.address || '',
        drivingRange: application.drivingRange?.maxDistance || '',
        certifications: Array.isArray(application.certifications) ? 
          application.certifications.map((cert: any) => typeof cert === 'string' ? cert : cert.name || '').filter(Boolean) : [],
        references: Array.isArray(application.references) ?
          application.references.map((ref: any) => `${ref.name || ''} (${ref.relationship || ''})`).filter(Boolean) : [],
        screeningScore: application.screeningScore ?? null
      }
    })
  }
}

async function gradeApplication(id: string, score: number) {
  'use server'
  await ensureServerSession()
  const user = await currentUser()
  if (!user || !isAdmin(user)) redirect('/not-authorized')
  await updateContractorApplicationScreeningScore(id, score, user.emailAddresses[0]?.emailAddress || 'unknown')
}

async function createTestApplication() {
  'use server'
  await ensureServerSession()
  const user = await currentUser()
  if (!user || !isAdmin(user)) redirect('/not-authorized')
  await createTestContractorApplication()
}

async function deleteApplication(id: string) {
  'use server'
  await ensureServerSession()
  const user = await currentUser()
  if (!user || !isAdmin(user)) redirect('/not-authorized')
  await deleteContractorApplication(id)
}

export default async function AdminApplicationsPage() {
  await ensureServerSession()
  const user = await currentUser()
  if (!user || !isAdmin(user)) {
    redirect('/not-authorized')
  }

  // Fetch all contractor applications, sorted by createdAt descending
  const applicationsData = await getAllContractorApplications();
  
  // Serialize timestamps before passing to client component
  const serializedApplicationsData = serializeTimestamps(applicationsData);
  
  // Ensure applicationsData is treated as an array of Application
  const applications = (serializedApplicationsData as Application[]).sort((a, b) => {
    let timeA = 0;
    if (a.createdAt) {
      if (typeof a.createdAt === 'number') timeA = a.createdAt;
      else if (typeof a.createdAt === 'string') timeA = new Date(a.createdAt).getTime();
      else if (a.createdAt instanceof Date) timeA = a.createdAt.getTime();
      else if (typeof a.createdAt === 'object' && 'seconds' in a.createdAt && 
               typeof a.createdAt.seconds === 'number' && 
               typeof a.createdAt.nanoseconds === 'number') { // Firestore Timestamp like object
        timeA = a.createdAt.seconds * 1000 + a.createdAt.nanoseconds / 1000000;
      }
    }

    let timeB = 0;
    if (b.createdAt) {
      if (typeof b.createdAt === 'number') timeB = b.createdAt;
      else if (typeof b.createdAt === 'string') timeB = new Date(b.createdAt).getTime();
      else if (b.createdAt instanceof Date) timeB = b.createdAt.getTime();
      else if (typeof b.createdAt === 'object' && 'seconds' in b.createdAt && 
               typeof b.createdAt.seconds === 'number' && 
               typeof b.createdAt.nanoseconds === 'number') { // Firestore Timestamp like object
        timeB = b.createdAt.seconds * 1000 + b.createdAt.nanoseconds / 1000000;
      }
    }
    return timeB - timeA; // Sort descending
  });

  return <AdminApplicationsClient
    applications={applications} // No longer need 'as any'
    onApprove={approveContractor}
    onReject={rejectContractor}
    onReinstate={reinstateContractor}
    onGrade={gradeApplication}
    onCreateTest={createTestApplication}
    onDelete={deleteApplication}
  />
} 