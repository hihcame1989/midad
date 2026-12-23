'use server'

import { and, count, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { db } from '@/lib/db'
import { projects } from '@/lib/db/schema'
import {
  isProjectKind,
  MAX_PROJECTS_PER_USER,
  PROJECT_LIMITS,
  projectIdPattern,
  type ProjectFormState,
} from '@/lib/projects'
import { requireUser } from '@/lib/session'

function failure(message: string): ProjectFormState {
  return { status: 'error', message, savedAt: null }
}

function parseProjectForm(formData: FormData) {
  const title = String(formData.get('title') ?? '').trim()
  const rawKind = String(formData.get('kind') ?? 'article')
  const kind = isProjectKind(rawKind) ? rawKind : 'article'
  const description = String(formData.get('description') ?? '').trim()
  const content = String(formData.get('content') ?? '')

  if (!title) return { ok: false as const, message: 'اكتب عنواناً للمشروع.' }
  if (title.length > PROJECT_LIMITS.title)
    return { ok: false as const, message: 'العنوان أطول من ١٢٠ حرفاً.' }
  if (description.length > PROJECT_LIMITS.description)
    return { ok: false as const, message: 'الوصف أطول من ٢٨٠ حرفاً.' }
  if (content.length > PROJECT_LIMITS.content)
    return { ok: false as const, message: 'النص أطول من الحد المسموح.' }

  return { ok: true as const, title, kind, description, content }
}

export async function createProject(
  _prevState: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const user = await requireUser()
  const parsed = parseProjectForm(formData)
  if (!parsed.ok) return failure(parsed.message)

  const [{ total }] = await db
    .select({ total: count() })
    .from(projects)
    .where(eq(projects.userId, user.id))

  if (total >= MAX_PROJECTS_PER_USER)
    return failure('وصلت الحد الأقصى لعدد المشاريع. احذف مشروعاً قديماً وأعد المحاولة.')

  const [created] = await db
    .insert(projects)
    .values({
      userId: user.id,
      title: parsed.title,
      kind: parsed.kind,
      description: parsed.description,
      content: '',
    })
    .returning({ id: projects.id })

  revalidatePath('/dashboard')
  redirect(`/dashboard/projects/${created.id}`)
}

export type SaveProjectInput = {
  projectId: string
  title: string
  kind: string
  description: string
  content: string
}

/** Used by the editor for both manual saves and debounced autosave. */
export async function saveProject(input: SaveProjectInput): Promise<ProjectFormState> {
  const user = await requireUser()
  const projectId = typeof input?.projectId === 'string' ? input.projectId : ''
  if (!projectIdPattern.test(projectId)) return failure('تعذّر العثور على المشروع.')

  const formData = new FormData()
  formData.set('title', typeof input.title === 'string' ? input.title : '')
  formData.set('kind', typeof input.kind === 'string' ? input.kind : 'article')
  formData.set('description', typeof input.description === 'string' ? input.description : '')
  formData.set('content', typeof input.content === 'string' ? input.content : '')

  const parsed = parseProjectForm(formData)
  if (!parsed.ok) return failure(parsed.message)

  const updated = await db
    .update(projects)
    .set({
      title: parsed.title,
      kind: parsed.kind,
      description: parsed.description,
      content: parsed.content,
      updatedAt: new Date(),
    })
    .where(and(eq(projects.id, projectId), eq(projects.userId, user.id)))
    .returning({ id: projects.id })

  if (updated.length === 0) return failure('تعذّر العثور على المشروع.')

  revalidatePath('/dashboard')
  revalidatePath(`/dashboard/projects/${projectId}`)

  return { status: 'saved', message: null, savedAt: new Date().toISOString() }
}

export async function deleteProject(projectId: string) {
  const user = await requireUser()
  if (!projectIdPattern.test(projectId)) redirect('/dashboard')

  await db
    .delete(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, user.id)))

  revalidatePath('/dashboard')
  redirect('/dashboard')
}
