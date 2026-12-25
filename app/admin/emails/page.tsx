import { currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { isAdmin } from '@/lib/auth/role-helpers'
import EmailsClient from './EmailsClient'

export default async function AdminEmailsPage() {
  const user = await currentUser()
  if (!user || !isAdmin(user)) redirect('/not-authorized')
  return <EmailsClient />
}
