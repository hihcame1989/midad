import { and, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { projects } from '@/lib/db/schema'
import { projectIdPattern } from '@/lib/projects'

export type ApiUser = {
  id: string
  name: string
}

export async function getApiUser(): Promise<ApiUser | null> {
  const session = await auth.api.getSession({ headers: await headers() })
  return session?.user ? { id: session.user.id, name: session.user.name } : null
}

export function jsonError(message: string, status: number, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status })
}

export const unauthorizedResponse = () => jsonError('يلزم تسجيل الدخول أولاً.', 401)
export const notFoundResponse = () => jsonError('تعذّر العثور على المشروع.', 404)

export async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) return null
    return body as Record<string, unknown>
  } catch {
    return null
  }
}

/**
 * Ownership is checked on the server for every AI request. A project that belongs
 * to someone else answers 404 so its existence is not leaked.
 */
export async function getOwnedProject(userId: string, projectId: unknown) {
  if (typeof projectId !== 'string' || !projectIdPattern.test(projectId)) return null

  const [project] = await db
    .select({
      id: projects.id,
      title: projects.title,
      kind: projects.kind,
      description: projects.description,
    })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .limit(1)

  return project ?? null
}

export function aiErrorMessage(error: unknown) {
  const raw =
    error instanceof Error
      ? `${error.message} ${error.cause instanceof Error ? error.cause.message : ''}`
      : String(error)

  if (/credit card|add-credit-card|billing|payment|insufficient|quota/i.test(raw)) {
    return 'خدمة الذكاء الاصطناعي تحتاج تفعيل رصيد Vercel AI Gateway. فعّل البطاقة في حساب Vercel ثم أعد المحاولة.'
  }
  if (/rate.?limit|too many requests|429/i.test(raw)) {
    return 'خدمة الذكاء الاصطناعي مزدحمة الآن. جرّب بعد لحظات.'
  }
  if (/timeout|timed out|aborted|abort/i.test(raw)) {
    return 'استغرق الطلب وقتاً أطول من المتوقع. جرّب مرة ثانية.'
  }
  return 'ما قدرنا نكمل الطلب الآن. جرّب مرة ثانية بعد قليل.'
}
