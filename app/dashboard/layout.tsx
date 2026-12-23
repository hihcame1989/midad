import type { Metadata } from 'next'

import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { requireUser } from '@/lib/session'

export const metadata: Metadata = {
  title: { default: 'لوحتي — مِداد', template: '%s — مِداد' },
  description: 'مساحة عملك في مِداد: أنشئ مشاريعك، اكتب مسوداتك، واحفظها في مكان واحد.',
}

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireUser()

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />
      <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12">{children}</main>
    </div>
  )
}
