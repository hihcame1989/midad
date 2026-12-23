import { desc, eq } from 'drizzle-orm'
import { streamText } from 'ai'

import { AI_LIMITS, isRewriteTone } from '@/lib/ai/config'
import {
  getApiUser,
  getOwnedProject,
  jsonError,
  notFoundResponse,
  readJsonBody,
  unauthorizedResponse,
} from '@/lib/ai/guard'
import { buildRewritePrompt } from '@/lib/ai/prompts'
import { aiModel } from '@/lib/ai/provider'
import { ndjsonTextStream } from '@/lib/ai/stream'
import { claimAiUsage, releaseAiUsage } from '@/lib/ai/usage'
import { db } from '@/lib/db'
import { voiceSamples } from '@/lib/db/schema'

export async function POST(request: Request) {
  const user = await getApiUser()
  if (!user) return unauthorizedResponse()

  const body = await readJsonBody(request)
  if (!body) return jsonError('طلب غير صالح.', 400)

  const project = await getOwnedProject(user.id, body.projectId)
  if (!project) return notFoundResponse()

  const text = typeof body.text === 'string' ? body.text : ''
  if (!text.trim()) return jsonError('حدّد نصاً أو اكتب شيئاً حتى نعيد صياغته.', 400)
  if (text.length > AI_LIMITS.rewriteChars) {
    return jsonError(
      `إعادة الصياغة تعمل على ${AI_LIMITS.rewriteChars.toLocaleString('ar-EG')} حرف في المرة. حدّد جزءاً أقصر من النص.`,
      400,
    )
  }

  const rawTone = typeof body.tone === 'string' ? body.tone : ''
  if (!isRewriteTone(rawTone)) return jsonError('اختر نبرة صحيحة لإعادة الصياغة.', 400)
  const tone = rawTone

  const useVoice = body.useVoice === true
  let samples: string[] = []
  if (useVoice) {
    const rows = await db
      .select({ content: voiceSamples.content })
      .from(voiceSamples)
      .where(eq(voiceSamples.userId, user.id))
      .orderBy(desc(voiceSamples.createdAt))
      .limit(AI_LIMITS.voiceSamplesMax)

    let budget = AI_LIMITS.voicePromptChars
    samples = rows
      .map((row) => row.content.trim())
      .filter(Boolean)
      .filter((content) => {
        if (budget <= 0) return false
        budget -= content.length
        return true
      })
  }

  const claim = await claimAiUsage(user.id)
  if (!claim.ok) {
    return jsonError(
      'وصلت حدّك اليومي من طلبات الذكاء الاصطناعي. عُد غداً أو أكمل التحرير يدوياً.',
      429,
      { usage: claim.usage, code: 'daily_limit' },
    )
  }

  const { instructions, prompt } = buildRewritePrompt({
    text,
    tone,
    voiceSamples: samples,
    kind: project.kind,
  })

  let providerError: unknown = null
  const result = streamText({
    model: aiModel(),
    instructions,
    prompt,
    maxOutputTokens: AI_LIMITS.rewriteOutputTokens,
    temperature: 0.5,
    abortSignal: request.signal,
    onError: ({ error }) => {
      providerError = error
      console.error('[ai/rewrite]', error)
    },
  })

  return ndjsonTextStream({
    textStream: result.textStream,
    usage: claim.usage,
    providerError: () => providerError,
    onError: async () => {
      if (!request.signal.aborted) await releaseAiUsage(user.id)
    },
  })
}
