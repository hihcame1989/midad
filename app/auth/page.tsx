import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, PenLine } from 'lucide-react'

import { AuthForm } from '@/components/auth/auth-form'
import { CorrectionCard } from '@/components/landing/correction-card'
import { ThemeToggle } from '@/components/theme-toggle'
import { content } from '@/lib/content'
import { getSessionUser } from '@/lib/session'

export const metadata: Metadata = {
  title: 'الدخول — مِداد',
  description:
    'ادخل إلى مساحة عملك في مِداد برمز تحقق مؤقت يُرسل إلى بريدك الإلكتروني، بدون كلمات مرور.',
}

export default async function AuthPage() {
  const user = await getSessionUser()
  if (user) redirect('/dashboard')

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/70">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
              <PenLine className="size-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-2xl leading-none font-bold">
              {content.brand.name}
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
              الرئيسية
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 sm:px-8 sm:py-16 lg:grid-cols-2 lg:items-center lg:gap-16">
        <section
          aria-labelledby="auth-title"
          className="rounded-3xl border border-border bg-card p-6 shadow-[0_30px_70px_-45px_var(--card-shadow)] sm:p-10"
        >
          <AuthForm />
        </section>

        <aside className="hidden flex-col gap-5 lg:flex">
          <CorrectionCard />
          <p className="px-2 text-sm leading-relaxed text-muted-foreground text-pretty">
            حسابك يحفظ مشاريعك ومسوداتك، وتقدر ترجع لها من أي متصفح برمز جديد يوصل إلى بريدك.
          </p>
        </aside>
      </main>
    </div>
  )
}
