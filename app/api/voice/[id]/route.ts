import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'

import { getApiUser, jsonError, unauthorizedResponse } from '@/lib/ai/guard'
import { db } from '@/lib/db'
import { voiceSamples } from '@/lib/db/schema'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getApiUser()
  if (!user) return unauthorizedResponse()

  const { id } = await params
  if (!uuidPattern.test(id)) return jsonError('النموذج غير موجود.', 404)

  const removed = await db
    .delete(voiceSamples)
    .where(and(eq(voiceSamples.id, id), eq(voiceSamples.userId, user.id)))
    .returning({ id: voiceSamples.id })

  if (removed.length === 0) return jsonError('النموذج غير موجود.', 404)

  return NextResponse.json({ ok: true })
}
