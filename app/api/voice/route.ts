import { count, desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'

import { AI_LIMITS } from '@/lib/ai/config'
import {
  getApiUser,
  jsonError,
  readJsonBody,
  unauthorizedResponse,
} from '@/lib/ai/guard'
import type { VoiceSampleDto } from '@/lib/ai/voice'
import { db } from '@/lib/db'
import { voiceSamples } from '@/lib/db/schema'

export async function GET() {
  const user = await getApiUser()
  if (!user) return unauthorizedResponse()

  const rows = await db
    .select({
      id: voiceSamples.id,
      content: voiceSamples.content,
      createdAt: voiceSamples.createdAt,
    })
    .from(voiceSamples)
    .where(eq(voiceSamples.userId, user.id))
    .orderBy(desc(voiceSamples.createdAt))
    .limit(AI_LIMITS.voiceSamplesMax)

  const samples: VoiceSampleDto[] = rows.map((row) => ({
    id: row.id,
    content: row.content,
    createdAt: row.createdAt.toISOString(),
  }))

  return NextResponse.json({ ok: true, samples })
}

export async function POST(request: Request) {
  const user = await getApiUser()
  if (!user) return unauthorizedResponse()

  const body = await readJsonBody(request)
  if (!body) return jsonError('طلب غير صالح.', 400)

  const content = typeof body.content === 'string' ? body.content.trim() : ''
  if (content.length < 20) {
    return jsonError('ألصق نموذجاً من كتابتك لا يقل عن ٢٠ حرفاً.', 400)
  }
  if (content.length > AI_LIMITS.voiceSampleChars) {
    return jsonError(
      `النموذج أطول من ${AI_LIMITS.voiceSampleChars.toLocaleString('ar-EG')} حرف. اقتصر على فقرة أو فقرتين.`,
      400,
    )
  }

  const [{ total }] = await db
    .select({ total: count() })
    .from(voiceSamples)
    .where(eq(voiceSamples.userId, user.id))

  if (total >= AI_LIMITS.voiceSamplesMax) {
    return jsonError(
      `وصلت الحد الأقصى (${AI_LIMITS.voiceSamplesMax} نماذج). احذف نموذجاً قديماً وأضف غيره.`,
      400,
    )
  }

  const [created] = await db
    .insert(voiceSamples)
    .values({ userId: user.id, content })
    .returning({
      id: voiceSamples.id,
      content: voiceSamples.content,
      createdAt: voiceSamples.createdAt,
    })

  return NextResponse.json({
    ok: true,
    sample: {
      id: created.id,
      content: created.content,
      createdAt: created.createdAt.toISOString(),
    } satisfies VoiceSampleDto,
  })
}
