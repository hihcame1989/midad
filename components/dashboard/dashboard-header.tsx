import Link from 'next/link'
import { PenLine } from 'lucide-react'

import { DashboardNav } from '@/components/dashboard/dashboard-nav'
import { SignOutButton } from '@/components/dashboard/sign-out-button'
import { ThemeToggle } from '@/components/theme-toggle'
import { content } from '@/lib/content'

export function DashboardHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
        <div className="flex items-center gap-4 sm:gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
              <PenLine className="size-5" aria-hidden="true" />
            </span>
            <span className="hidden font-heading text-2xl leading-none font-bold sm:inline">
              {content.brand.name}
            </span>
            <span className="sr-only">— الصفحة الرئيسية</span>
          </Link>
          <DashboardNav />
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <SignOutButton />
        </div>
      </div>
    </header>
  )
}
