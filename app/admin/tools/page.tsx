import { currentUser } from '@clerk/nextjs/server'
import { getUserRole } from '@/lib/auth/role-helpers'
import { redirect } from 'next/navigation'
import CalendarDays from './CalendarDays'


export default async function AdminToolsPage() {
  const user = await currentUser()
  const role = getUserRole(user)
  if (!user || role !== 'admin') {
    redirect('/not-authorized')
  }

  return (
    <main className="mx-auto max-w-xl space-y-6 px-4 py-8">
      <h1 className="text-3xl font-bold">Admin Tools</h1>
      <CalendarDays />
    </main>
  )
}
