import type { Metadata } from 'next'
import { count, eq } from 'drizzle-orm'
import { ShieldCheck } from 'lucide-react'

import { SignOutButton } from '@/components/dashboard/sign-out-button'
import { db } from '@/lib/db'
import { projects } from '@/lib/db/schema'
import { formatDate } from '@/lib/projects'
import { requireUser } from '@/lib/session'

export const metadata: Metadata = { title: 'الحساب' }

export default async function AccountPage() {
  const user = await requireUser()

  const [{ total }] = await db
    .select({ total: count() })
    .from(projects)
    .where(eq(projects.userId, user.id))

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground">
          <span className="inline-block size-1.5 rounded-full bg-accent" aria-hidden="true" />
          بياناتك
        </p>
        <h1 className="font-heading text-3xl font-bold sm:text-4xl">الحساب</h1>
        <p className="max-w-xl leading-relaxed text-muted-foreground text-pretty">
          ملخص مساحتك في مِداد وطريقة الدخول إليها.
        </p>
      </header>

      <section
        aria-label="بيانات الحساب"
        className="flex max-w-3xl flex-col gap-6 rounded-3xl border border-border bg-card p-6 shadow-[0_30px_70px_-45px_var(--card-shadow)] sm:p-8"
      >
        <dl className="grid gap-6 sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium tracking-wide text-muted-foreground">
              البريد الإلكتروني
            </dt>
            <dd className="font-medium break-all text-foreground" dir="ltr">
              {user.email}
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium tracking-wide text-muted-foreground">
              عضو منذ
            </dt>
            <dd className="font-medium text-foreground">{formatDate(user.createdAt)}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium tracking-wide text-muted-foreground">
              المشاريع
            </dt>
            <dd className="font-medium text-foreground">{total.toLocaleString('ar')}</dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
          <p className="flex max-w-md items-start gap-2 text-sm leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            تدخل برمز مؤقت يُرسل إلى بريدك، فلا توجد كلمة مرور تحفظها. بعد تسجيل الخروج
            تحتاج رمزاً جديداً للدخول.
          </p>
          <SignOutButton />
        </div>
      </section>
    </div>
  )
}
