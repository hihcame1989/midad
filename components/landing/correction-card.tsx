import { ArrowDown, FileText } from 'lucide-react'

import { content } from '@/lib/content'

export function CorrectionCard() {
  const { draft } = content

  return (
    <figure className="rounded-3xl border border-border bg-card p-6 shadow-[0_30px_70px_-45px_oklch(0.345_0.068_248/0.55)] sm:p-8">
      <figcaption className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          <FileText className="size-4" aria-hidden="true" />
          {draft.fileLabel}
        </span>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
          {draft.badge}
        </span>
      </figcaption>

      <div className="pt-6">
        <span className="text-xs font-medium tracking-wide text-accent">
          {draft.beforeLabel}
        </span>
        <p className="mt-3 text-lg leading-loose text-muted-foreground sm:text-xl">
          <span className="mark-fix">انشاء</span> موقع جديد{' '}
          <span className="mark-fix">يكون سهل الاستخدام</span>{' '}
          <span className="mark-fix">و يوفر</span> خدمة{' '}
          <span className="mark-fix">سريعه</span> للعملاء
        </p>
      </div>

      <div className="my-6 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        <ArrowDown className="size-4 text-primary" />
        <span className="h-px flex-1 bg-border" />
      </div>

      <div>
        <span className="text-xs font-medium tracking-wide text-primary">
          {draft.afterLabel}
        </span>
        <p className="mt-3 text-lg leading-loose font-medium text-foreground sm:text-xl">
          <span className="tok-fix">إنشاء</span> موقع جديد{' '}
          <span className="tok-fix" style={{ animationDelay: '1.15s' }}>
            سهل الاستخدام
          </span>{' '}
          <span className="tok-fix" style={{ animationDelay: '1.25s' }}>
            يوفّر
          </span>{' '}
          خدمة{' '}
          <span className="tok-fix" style={{ animationDelay: '1.35s' }}>
            سريعة
          </span>{' '}
          للعملاء.
        </p>
      </div>

      <ul className="mt-7 grid gap-2 border-t border-border pt-5 sm:grid-cols-3">
        {draft.corrections.map((item) => (
          <li
            key={item.from}
            className="rounded-xl bg-secondary/70 px-3 py-2 text-xs leading-relaxed text-secondary-foreground"
          >
            <span className="mb-1 block font-medium text-accent">{item.type}</span>
            <span className="text-muted-foreground line-through decoration-accent/70">
              {item.from}
            </span>
            <span className="mx-1 text-muted-foreground" aria-hidden="true">
              ←
            </span>
            <span className="font-medium text-primary">{item.to}</span>
          </li>
        ))}
      </ul>
    </figure>
  )
}
