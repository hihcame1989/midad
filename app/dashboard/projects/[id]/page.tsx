import type { Metadata } from 'next'
import { and, eq } from 'drizzle-orm'
import { notFound } from 'next/navigation'

import { ProjectWorkspace } from '@/components/dashboard/project-workspace'
import { db } from '@/lib/db'
import { projects } from '@/lib/db/schema'
import { formatDate, projectIdPattern } from '@/lib/projects'
import { requireUser } from '@/lib/session'

export const metadata: Metadata = { title: 'محرر المشروع' }

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser()
  const { id } = await params
  if (!projectIdPattern.test(id)) notFound()

  const [project] = await db
    .select({
      id: projects.id,
      title: projects.title,
      kind: projects.kind,
      description: projects.description,
      content: projects.content,
      updatedAt: projects.updatedAt,
    })
    .from(projects)
    .where(and(eq(projects.id, id), eq(projects.userId, user.id)))
    .limit(1)

  if (!project) notFound()

  return (
    <ProjectWorkspace
      project={{
        id: project.id,
        title: project.title,
        kind: project.kind,
        description: project.description,
        content: project.content,
        updatedAtLabel: formatDate(project.updatedAt),
      }}
    />
  )
}
