'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Calendar, 
  GraduationCap, 
  Briefcase, 
  Award, 
  Users, 
  Car,
  Clock,
  FileText
} from 'lucide-react'
import { SCREENING_QUESTIONS } from '@/lib/screening/questions'
import { isLostFile } from '@/lib/avatars'

/** A W-9 that is there and still opens. */
const hasW9 = (application: { w9Url?: string }) => Boolean(application.w9Url) && !isLostFile(application.w9Url)

export interface Application {
  id: string;
  userId?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  createdAt: string | Date | { seconds: number; nanoseconds: number }; // Can be string, Date, or Firestore timestamp
  status: 'pending' | 'approved' | 'rejected';
  w9Url?: string;
  certifications?: Array<{ name?: string } | string>;
  education?: Array<{
    degree?: string;
    fieldOfStudy?: string;
    school?: string;
    cityState?: string;
    yearStarted?: string | number;
    yearEnded?: string | number;
    present?: boolean;
  }>;
  skills?: string[];
  experience?: Array<{
    title?: string;
    employer?: string;
    description?: string;
    yearStarted?: string | number;
    startDate?: string | Date;
    yearEnded?: string | number;
    endDate?: string | Date;
    present?: boolean;
  }>;
  references?: Array<{
    name?: string;
    email?: string;
    phone?: string;
    relationship?: string;
    notes?: string;
  }>;
  drivingRange?: {
    maxDistance?: string;
    willTravelOutside?: string;
  };
  screeningAnswers?: Record<string, string>;
  assignedQuestionIds?: string[];
  screeningScore?: number | null;
  gradedAt?: string | Date | { seconds: number; nanoseconds: number } | null;
  gradedByEmail?: string | null;
  isTestData?: boolean;
  // Add other potential fields with specific types
  [key: string]: unknown; // Allow other properties not explicitly defined with unknown type
}

function formatDate(date: Date | string | { seconds: number; nanoseconds: number } | null) {
  if (!date) return '-'
  if (typeof date === 'string') return new Date(date).toLocaleDateString()
  if (date instanceof Date) return date.toLocaleDateString()
  // Handle Firestore timestamp
  if ('seconds' in date && 'nanoseconds' in date) {
    return new Date(date.seconds * 1000).toLocaleDateString()
  }
  return '-'
}

function formatDateTime(date: Date | string | { seconds: number; nanoseconds: number } | null) {
  if (!date) return '-'
  if (typeof date === 'string') return new Date(date).toLocaleString()
  if (date instanceof Date) return date.toLocaleString()
  // Handle Firestore timestamp
  if ('seconds' in date && 'nanoseconds' in date) {
    return new Date(date.seconds * 1000).toLocaleString()
  }
  return '-'
}

function getStatusColor(status: string) {
  switch (status) {
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200'
    case 'approved':
      return 'bg-green-100 text-green-800 border-green-200'
    case 'rejected':
      return 'bg-red-100 text-red-800 border-red-200'
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200'
  }
}

function getScoreColor(score: number | null | undefined) {
  if (score == null) return 'bg-gray-100 text-gray-600 border-gray-200'
  if (score <= 70) return 'bg-red-100 text-red-800 border-red-200'
  return 'bg-green-100 text-green-800 border-green-200'
}

function formatExperience(exp: any) {
  const title = exp.title || 'Position'
  const employer = exp.employer || 'Company'
  const startYear = exp.yearStarted || (exp.startDate ? new Date(exp.startDate).getFullYear() : '')
  const endYear = exp.present ? 'Present' : (exp.yearEnded || (exp.endDate ? new Date(exp.endDate).getFullYear() : ''))
  const duration = startYear && endYear ? `${startYear} - ${endYear}` : ''
  
  return {
    title,
    employer,
    duration,
    description: exp.description || ''
  }
}

function formatEducation(edu: any) {
  const degree = edu.degree || 'Degree'
  const field = edu.fieldOfStudy || 'Field of Study'
  const school = edu.school || 'Institution'
  const location = edu.cityState || ''
  const startYear = edu.yearStarted || ''
  const endYear = edu.present ? 'Present' : (edu.yearEnded || '')
  const duration = startYear && endYear ? `${startYear} - ${endYear}` : ''
  
  return {
    degree,
    field,
    school,
    location,
    duration
  }
}

export default function AdminApplicationsClient({ applications, onApprove, onReject, onReinstate, onGrade, onCreateTest, onDelete }: {
  applications: Application[], // Use the Application interface
  onApprove: (id: string) => Promise<void>,
  onReject: (id: string) => Promise<void>,
  onReinstate: (id: string) => Promise<void>,
  onGrade: (id: string, score: number) => Promise<void>,
  onCreateTest: () => Promise<void>,
  onDelete: (id: string) => Promise<void>,
}) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending')
  const [search, setSearch] = useState('')
  const [date, setDate] = useState('')
  const [actionStatus, setActionStatus] = useState<{ [id: string]: 'idle' | 'loading' | 'success' }>({})
  const [expandedScreening, setExpandedScreening] = useState<{ [id: string]: boolean }>({})
  const [scoreDrafts, setScoreDrafts] = useState<{ [id: string]: string }>({})
  const [creatingTest, setCreatingTest] = useState(false)

  const filtered = applications.filter(a => {
    if (filter !== 'all' && a.status !== filter) return false
    if (search) {
      const s = search.toLowerCase()
      if (!(
        (a.firstName && a.firstName.toLowerCase().includes(s)) ||
        (a.lastName && a.lastName.toLowerCase().includes(s)) ||
        (a.email && a.email.toLowerCase().includes(s)) ||
        (a.phone && a.phone.toLowerCase().includes(s))
      )) return false
    }
    if (date) {
      const d = typeof a.createdAt === 'string' 
        ? new Date(a.createdAt) 
        : a.createdAt instanceof Date 
          ? a.createdAt 
          : 'seconds' in a.createdAt 
            ? new Date(a.createdAt.seconds * 1000) 
            : null
      if (!d) return false
      const filterDate = new Date(date)
      if (d.toDateString() !== filterDate.toDateString()) return false
    }
    return true
  })

  // Surface ungraded and low-scoring pending applications at the top of the queue.
  const sorted = (filter === 'pending' || filter === 'all')
    ? [...filtered].sort((a, b) => {
        const priority = (app: Application) => {
          if (app.status !== 'pending') return 2
          if (app.screeningScore == null || app.screeningScore <= 70) return 0
          return 1
        }
        return priority(a) - priority(b)
      })
    : filtered

  const handleAction = async (id: string, action: 'approve' | 'reject' | 'reinstate') => {
    // One tap used to give or take away a sitter's access, so ask first.
    const person = applications.find((a) => a.id === id)
    const name = `${person?.firstName ?? ''} ${person?.lastName ?? ''}`.trim() || 'this applicant'
    const ask =
      action === 'approve'
        ? `Approve ${name} as a sitter?`
        : action === 'reject'
          ? person?.status === 'approved' ? `Remove ${name} as a sitter?` : `Reject ${name}'s application?`
          : null
    if (ask && !window.confirm(ask)) return
    setActionStatus(s => ({ ...s, [id]: 'loading' }))
    try {
      if (action === 'approve') await onApprove(id)
      if (action === 'reject') await onReject(id)
      if (action === 'reinstate') await onReinstate(id)
      setActionStatus(s => ({ ...s, [id]: 'success' }))
      window.location.reload()
    } catch {
      setActionStatus(s => ({ ...s, [id]: 'idle' }))
    }
  }

  const handleGrade = async (id: string) => {
    const score = Number(scoreDrafts[id])
    if (!Number.isInteger(score) || score < 0 || score > 100) return
    setActionStatus(s => ({ ...s, [id]: 'loading' }))
    try {
      await onGrade(id, score)
      window.location.reload()
    } catch {
      setActionStatus(s => ({ ...s, [id]: 'idle' }))
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test application? This cannot be undone.')) return
    setActionStatus(s => ({ ...s, [id]: 'loading' }))
    try {
      await onDelete(id)
      window.location.reload()
    } catch {
      setActionStatus(s => ({ ...s, [id]: 'idle' }))
    }
  }

  const handleCreateTest = async () => {
    setCreatingTest(true)
    try {
      await onCreateTest()
      window.location.reload()
    } catch {
      setCreatingTest(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Contractor Applications</h1>
        <p className="text-gray-600">Review and manage contractor applications for the platform</p>
      </div>

      {/* Filters and Search */}
      <Card className="mb-8">
        <CardContent className="pt-6">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-end">
            <div className="flex flex-wrap gap-2">
              <Button 
                variant={filter === 'all' ? 'default' : 'outline'} 
                onClick={() => setFilter('all')}
                className="min-w-[80px]"
              >
                All ({applications.length})
              </Button>
              <Button 
                variant={filter === 'pending' ? 'default' : 'outline'} 
                onClick={() => setFilter('pending')}
                className="min-w-[80px]"
              >
                Pending ({applications.filter(a => a.status === 'pending').length})
              </Button>
              <Button 
                variant={filter === 'approved' ? 'default' : 'outline'} 
                onClick={() => setFilter('approved')}
                className="min-w-[80px]"
              >
                Approved ({applications.filter(a => a.status === 'approved').length})
              </Button>
              <Button 
                variant={filter === 'rejected' ? 'default' : 'outline'} 
                onClick={() => setFilter('rejected')}
                className="min-w-[80px]"
              >
                Rejected ({applications.filter(a => a.status === 'rejected').length})
              </Button>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 flex-1 lg:max-w-md">
              <Input
                placeholder="Search by name, email, or phone"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="flex-1"
              />
              <Input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full sm:w-auto"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={creatingTest}
              onClick={handleCreateTest}
              className="min-w-[160px]"
            >
              {creatingTest ? 'Seeding...' : 'Seed Test Application'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Applications List */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <div className="text-gray-500 text-lg">No applications found</div>
            <p className="text-gray-400 mt-2">Try adjusting your filters or search criteria</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6 lg:max-h-[max(20rem,calc(100vh-22rem))] lg:space-y-4 lg:overflow-y-auto">
          {sorted.map((application: Application) => (
            <Card key={application.id} className="overflow-hidden">
              <CardHeader className="bg-gray-50 border-b">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2 sm:gap-3">
                      <User className="h-5 w-5 text-gray-500" />
                      <CardTitle className="text-xl">
                        {application.firstName} {application.lastName}
                      </CardTitle>
                      <Badge className={`${getStatusColor(application.status)} capitalize`}>
                        {application.status}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={`${hasW9(application) ? 'bg-green-50 text-green-700 border-green-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}
                      >
                        {hasW9(application) ? 'W-9 on file' : 'W-9 missing'}
                      </Badge>
                      <Badge className={getScoreColor(application.screeningScore)}>
                        {application.screeningScore == null ? 'Not graded yet' : `Screening: ${application.screeningScore}`}
                      </Badge>
                      {application.isTestData && (
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                          Test data
                        </Badge>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        <span>{application.email || 'No email provided'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4" />
                        <span>{application.phone || 'No phone provided'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span>Submitted {formatDate(application.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex gap-2 flex-wrap">
                    {application.status === 'pending' && (
                      <>
                        <Button
                          variant="default"
                          disabled={actionStatus[application.id] === 'loading'}
                          onClick={() => handleAction(application.id, 'approve')}
                          className="min-w-[100px]"
                        >
                          {actionStatus[application.id] === 'loading' ? 'Approving...' : 
                           actionStatus[application.id] === 'success' ? 'Approved!' : 'Approve'}
                        </Button>
                        <Button
                          variant="destructive"
                          disabled={actionStatus[application.id] === 'loading'}
                          onClick={() => handleAction(application.id, 'reject')}
                          className="min-w-[100px]"
                        >
                          {actionStatus[application.id] === 'loading' ? 'Rejecting...' : 
                           actionStatus[application.id] === 'success' ? 'Rejected!' : 'Reject'}
                        </Button>
                      </>
                    )}
                    {application.status === 'approved' && (
                      <Button
                        variant="destructive"
                        disabled={actionStatus[application.id] === 'loading'}
                        onClick={() => handleAction(application.id, 'reject')}
                        className="min-w-[100px]"
                      >
                        {actionStatus[application.id] === 'loading' ? 'Removing...' : 
                         actionStatus[application.id] === 'success' ? 'Removed!' : 'Remove'}
                      </Button>
                    )}
                    {application.status === 'rejected' && (
                      <Button
                        variant="default"
                        disabled={actionStatus[application.id] === 'loading'}
                        onClick={() => handleAction(application.id, 'reinstate')}
                        className="min-w-[100px]"
                      >
                        {actionStatus[application.id] === 'loading' ? 'Reinstating...' :
                         actionStatus[application.id] === 'success' ? 'Reinstated!' : 'Reinstate'}
                      </Button>
                    )}
                    {application.isTestData && (
                      <Button
                        variant="outline"
                        disabled={actionStatus[application.id] === 'loading'}
                        onClick={() => handleDelete(application.id)}
                        className="min-w-[100px]"
                      >
                        {actionStatus[application.id] === 'loading' ? 'Deleting...' : 'Delete'}
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-6">
                {/* Contact & Location Info */}
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <MapPin className="h-4 w-4 text-gray-500" />
                    <h3 className="font-semibold text-gray-900">Contact & Location</h3>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-700">Address:</span>
                        <p className="text-gray-600 mt-1">
                          {[application.address, application.city, application.state, application.country, application.postalCode]
                            .filter(Boolean).join(', ') || 'No address provided'}
                        </p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Driving Range:</span>
                        <p className="text-gray-600 mt-1">
                          {application.drivingRange?.maxDistance ? `${application.drivingRange.maxDistance} miles` : 'Not specified'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* W-9 */}
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="h-4 w-4 text-gray-500" />
                    <h3 className="font-semibold text-gray-900">W-9</h3>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    {isLostFile(application.w9Url) ? (
                      <div className="text-amber-600">This W-9 was saved in the old file storage and no longer opens. Ask the sitter to send it again.</div>
                    ) : application.w9Url ? (
                      <a
                        href={String(application.w9Url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 underline"
                      >
                        View W-9 (PDF)
                      </a>
                    ) : (
                      <div className="text-amber-600">No W-9 on file</div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left Column */}
                  <div className="space-y-6">
                    {/* Experience */}
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <Briefcase className="h-4 w-4 text-gray-500" />
                        <h3 className="font-semibold text-gray-900">Professional Experience</h3>
                      </div>
                      <div className="space-y-3">
                        {Array.isArray(application.experience) && application.experience.length > 0 ? (
                          application.experience.map((exp, i) => {
                            const formatted = formatExperience(exp)
                            return (
                              <div key={i} className="border-l-2 border-blue-200 pl-4 py-2">
                                <div className="font-medium text-gray-900">{formatted.title}</div>
                                <div className="text-sm text-gray-600">{formatted.employer}</div>
                                {formatted.duration && (
                                  <div className="text-xs text-gray-500 mt-1">{formatted.duration}</div>
                                )}
                                {formatted.description && (
                                  <p className="text-sm text-gray-700 mt-2">{formatted.description}</p>
                                )}
                              </div>
                            )
                          })
                        ) : (
                          <div className="text-gray-500 italic py-4">No experience information provided</div>
                        )}
                      </div>
                    </div>

                    {/* Certifications */}
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <Award className="h-4 w-4 text-gray-500" />
                        <h3 className="font-semibold text-gray-900">Certifications</h3>
                      </div>
                      <div className="space-y-2">
                        {Array.isArray(application.certifications) && application.certifications.length > 0 ? (
                          application.certifications.map((cert, i) => (
                            <div key={i} className="flex items-center gap-2">
                              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              <span className="text-sm text-gray-700">
                                {typeof cert === 'string' ? cert : cert.name || 'Certification'}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="text-gray-500 italic">No certifications listed</div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="space-y-6">
                    {/* Education */}
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <GraduationCap className="h-4 w-4 text-gray-500" />
                        <h3 className="font-semibold text-gray-900">Education</h3>
                      </div>
                      <div className="space-y-3">
                        {Array.isArray(application.education) && application.education.length > 0 ? (
                          application.education.map((edu, i) => {
                            const formatted = formatEducation(edu)
                            return (
                              <div key={i} className="border-l-2 border-green-200 pl-4 py-2">
                                <div className="font-medium text-gray-900">{formatted.degree}</div>
                                <div className="text-sm text-gray-600">{formatted.field}</div>
                                <div className="text-sm text-gray-600">{formatted.school}</div>
                                {formatted.location && (
                                  <div className="text-xs text-gray-500">{formatted.location}</div>
                                )}
                                {formatted.duration && (
                                  <div className="text-xs text-gray-500 mt-1">{formatted.duration}</div>
                                )}
                              </div>
                            )
                          })
                        ) : (
                          <div className="text-gray-500 italic py-4">No education information provided</div>
                        )}
                      </div>
                    </div>

                    {/* References */}
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <Users className="h-4 w-4 text-gray-500" />
                        <h3 className="font-semibold text-gray-900">References</h3>
                      </div>
                      <div className="space-y-3">
                        {Array.isArray(application.references) && application.references.length > 0 ? (
                          application.references.map((ref, i) => (
                            <div key={i} className="bg-gray-50 rounded-lg p-3">
                              <div className="font-medium text-gray-900">{ref.name || 'Reference'}</div>
                              <div className="text-sm text-gray-600">{ref.relationship || 'Relationship not specified'}</div>
                              <div className="text-sm text-gray-600 mt-1">
                                {ref.email && <span>{ref.email}</span>}
                                {ref.email && ref.phone && <span> • </span>}
                                {ref.phone && <span>{ref.phone}</span>}
                              </div>
                              {ref.notes && (
                                <p className="text-sm text-gray-700 mt-2 italic">"{ref.notes}"</p>
                              )}
                            </div>
                          ))
                        ) : (
                          <div className="text-gray-500 italic">No references provided</div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Skills */}
                {Array.isArray(application.skills) && application.skills.length > 0 && (
                  <div className="mt-6 pt-6 border-t">
                    <h3 className="font-semibold text-gray-900 mb-3">Skills & Specializations</h3>
                    <div className="flex flex-wrap gap-2">
                      {application.skills.map((skill, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Screening Quiz */}
                <div className="mt-6 pt-6 border-t">
                  <button
                    type="button"
                    onClick={() => setExpandedScreening(s => ({ ...s, [application.id]: !s[application.id] }))}
                    className="flex items-center gap-2 font-semibold text-gray-900"
                  >
                    <FileText className="h-4 w-4 text-gray-500" />
                    Screening Quiz Answers ({application.assignedQuestionIds?.length ?? Object.keys(application.screeningAnswers || {}).length})
                    <span className="text-xs font-normal text-gray-500">
                      ({expandedScreening[application.id] ? 'hide' : 'show'})
                    </span>
                  </button>
                  {expandedScreening[application.id] && (
                    <div className="mt-4 space-y-4">
                      {(application.assignedQuestionIds?.length
                        ? SCREENING_QUESTIONS.filter(q => application.assignedQuestionIds!.includes(q.id))
                        // Older applications submitted before random assignment had all 28 answered.
                        : SCREENING_QUESTIONS.filter(q => application.screeningAnswers?.[q.id])
                      ).map(q => (
                        <div key={q.id} className="border-l-2 border-blue-200 pl-4 py-2">
                          <div className="font-medium text-gray-900 text-sm">{q.prompt}</div>
                          <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">
                            {application.screeningAnswers?.[q.id] || <span className="italic text-gray-400">No answer</span>}
                          </p>
                          <details className="mt-1">
                            <summary className="text-xs text-blue-600 cursor-pointer select-none">Show expected focus</summary>
                            <p className="text-xs text-gray-500 mt-1">{q.expectedFocus}</p>
                          </details>
                        </div>
                      ))}
                      <div className="flex items-center gap-2 pt-2">
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          placeholder="Score (0-100)"
                          value={scoreDrafts[application.id] ?? (application.screeningScore ?? '')}
                          onChange={e => setScoreDrafts(s => ({ ...s, [application.id]: e.target.value }))}
                          className="w-32"
                        />
                        <Button
                          type="button"
                          disabled={
                            actionStatus[application.id] === 'loading' ||
                            !Number.isInteger(Number(scoreDrafts[application.id])) ||
                            Number(scoreDrafts[application.id]) < 0 ||
                            Number(scoreDrafts[application.id]) > 100
                          }
                          onClick={() => handleGrade(application.id)}
                        >
                          {actionStatus[application.id] === 'loading' ? 'Saving...' : 'Save Score'}
                        </Button>
                        {application.gradedByEmail && (
                          <span className="text-xs text-gray-500">
                            Last graded by {application.gradedByEmail}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Application Details */}
                <div className="mt-6 pt-6 border-t">
                  <div className="text-xs text-gray-500">
                    Application ID: {application.id} • Submitted: {formatDateTime(application.createdAt)}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
} 