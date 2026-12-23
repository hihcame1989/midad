'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { cn } from '@/lib/utils'

const links = [
  { href: '/dashboard', label: 'مشاريعي' },
  { href: '/dashboard/account', label: 'الحساب' },
]

export function DashboardNav() {
  const pathname = usePathname()

  return (
    <nav aria-label="تنقل لوحة التحكم" className="flex items-center gap-1 text-sm">
      {links.map((link) => {
        const active =
          link.href === '/dashboard'
            ? pathname === '/dashboard' || pathname.startsWith('/dashboard/projects')
            : pathname.startsWith(link.href)

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'rounded-lg px-3 py-2 transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              active
                ? 'bg-secondary font-medium text-secondary-foreground'
                : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground',
            )}
          >
            {link.label}
          </Link>
        )
      })}
    </nav>
  )
}
