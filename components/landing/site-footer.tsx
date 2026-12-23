import { PenLine } from 'lucide-react'

import { content } from '@/lib/content'

export function SiteFooter() {
  const { footer, brand } = content

  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-center gap-3">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <PenLine className="size-4" aria-hidden="true" />
          </span>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{brand.name}</span> — {footer.note}
          </p>
        </div>

        <nav aria-label="روابط التذييل">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {footer.links.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="transition-colors hover:text-foreground">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  )
}
