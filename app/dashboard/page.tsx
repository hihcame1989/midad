import type { Metadata } from 'next'
import { desc, eq } from 'drizzle-orm'
import { PenLine } from 'lucide-react'

import { CreateProjectForm } from '@/components/dashboard/create-project-form'
import { ProjectCard } from '@/components/dashboard/project-card'
import { db } from '@/lib/db'
import { projects } from '@/lib/db/schema'
import { MAX_PROJECTS_PER_USER } from '@/lib/projects'
import { requireUser } from '@/lib/session'

export const metadata: Metadata = { title: 'مشاريعي' }

export default async function DashboardPage() {
  const user = await requireUser()

  const rows = await db
    .select({
      id: projects.id,
      title: projects.title,
      kind: projects.kind,
      description: projects.description,
      updatedAt: projects.updatedAt,
    })
    .from(projects)
    .where(eq(projects.userId, user.id))
    .orderBy(desc(projects.updatedAt))
    .limit(MAX_PROJECTS_PER_USER)

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground">
          <span className="inline-block size-1.5 rounded-full bg-accent" aria-hidden="true" />
          مساحتك الكتابية
        </p>
        <h1 className="font-heading text-3xl font-bold sm:text-4xl">مشاريعي</h1>
        <p className="max-w-xl leading-relaxed text-muted-foreground text-pretty">
          كل مشاريعك محفوظة هنا. افتح أي مشروع لتكمل الكتابة، أو ابدأ واحداً جديداً من
          النموذج.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[21rem_1fr] lg:items-start">
        <CreateProjectForm />

        <section aria-labelledby="projects-list-title" className="flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <h2 id="projects-list-title" className="font-heading text-xl font-bold">
              أحدث المشاريع
            </h2>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
              {rows.length.toLocaleString('ar')}
            </span>
          </div>

          {rows.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-primary">
                <PenLine className="size-5" aria-hidden="true" />
              </span>
              <h3 className="font-heading text-lg font-bold">ما عندك مشاريع بعد</h3>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground text-pretty">
                ابدأ من نموذج «مشروع جديد» بجوار هذا القسم، واختر نوع النص وسمِّه،
                وبنفتح لك المحرّر مباشرة.
              </p>
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {rows.map((project) => (
                <ProjectCard
                  key={project.id}
                  id={project.id}
                  title={project.title}
                  kind={project.kind}
                  description={project.description}
                  updatedAt={project.updatedAt}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
