import { PenLine } from 'lucide-react'

import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { content } from '@/lib/content'
import { getSessionUser } from '@/lib/session'

export async function SiteHeader() {
  const user = await getSessionUser()

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
        <a
          href="#top"
          className="flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
            <PenLine className="size-5" aria-hidden="true" />
          </span>
          <span className="font-heading text-2xl leading-none font-bold">
            {content.brand.name}
          </span>
          <span className="sr-only">— الصفحة الرئيسية</span>
        </a>

        <nav aria-label="التنقل الرئيسي" className="hidden items-center gap-7 md:flex">
          {content.nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <Button
              render={<a href="/dashboard" />}
              nativeButton={false}
              className="h-10 rounded-xl px-4 text-sm font-medium"
            >
              لوحتي
            </Button>
          ) : (
            <>
              <Button
                render={<a href="/auth" />}
                nativeButton={false}
                variant="ghost"
                className="hidden h-10 rounded-xl px-3.5 text-sm font-medium sm:inline-flex"
              >
                دخول
              </Button>
              <Button
                render={<a href="/auth" />}
                nativeButton={false}
                className="h-10 rounded-xl px-4 text-sm font-medium"
              >
                ابدأ مجاناً
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
