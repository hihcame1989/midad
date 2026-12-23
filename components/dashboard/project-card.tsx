import Link from 'next/link'
import { ArrowLeft, FileText } from 'lucide-react'

import { formatDate, kindLabel } from '@/lib/projects'

type ProjectCardProps = {
  id: string
  title: string
  kind: string
  description: string
  updatedAt: Date
}

export function ProjectCard({ id, title, kind, description, updatedAt }: ProjectCardProps) {
  return (
    <li className="h-full">
      <Link
        href={`/dashboard/projects/${id}`}
        className="group flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-5 transition-all hover:border-primary/40 hover:shadow-[0_20px_45px_-35px_var(--card-shadow)] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
            <FileText className="size-3.5" aria-hidden="true" />
            {kindLabel(kind)}
          </span>
          <ArrowLeft
            className="size-4 text-muted-foreground transition-transform group-hover:-translate-x-1 group-hover:text-primary"
            aria-hidden="true"
          />
        </div>

        <h3 className="font-heading text-lg leading-snug font-bold text-balance">{title}</h3>

        {description ? (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}

        <p className="mt-auto pt-1 text-xs text-muted-foreground/80">
          آخر تعديل: {formatDate(updatedAt)}
        </p>
      </Link>
    </li>
  )
}
