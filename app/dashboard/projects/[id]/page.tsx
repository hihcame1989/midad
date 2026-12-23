import type { Metadata } from 'next'
import { and, desc, eq } from 'drizzle-orm'
import { notFound } from 'next/navigation'

import { ProjectWorkspace } from '@/components/dashboard/project-workspace'
import { AI_LIMITS } from '@/lib/ai/config'
import { getAiUsage } from '@/lib/ai/usage'
import { db } from '@/lib/db'
import { projects, voiceSamples } from '@/lib/db/schema'
import { formatDate, projectIdPattern } from '@/lib/projects'
import { requireUser } from '@/lib/session'

export const metadata: Metadata = { title: 'محرر المشروع' }

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser()
  const { id } = await params
  if (!projectIdPattern.test(id)) notFound()

  const [[project], voiceRows, usage] = await Promise.all([
    db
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
      .limit(1),
    db
      .select({
        id: voiceSamples.id,
        content: voiceSamples.content,
        createdAt: voiceSamples.createdAt,
      })
      .from(voiceSamples)
      .where(eq(voiceSamples.userId, user.id))
      .orderBy(desc(voiceSamples.createdAt))
      .limit(AI_LIMITS.voiceSamplesMax),
    getAiUsage(user.id),
  ])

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
      voiceSamples={voiceRows.map((row) => ({
        id: row.id,
        content: row.content,
        createdAt: row.createdAt.toISOString(),
      }))}
      usage={usage}
    />
  )
}
