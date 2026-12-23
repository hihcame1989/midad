import { randomUUID } from 'node:crypto'

import { generateText, NoObjectGeneratedError, Output } from 'ai'
import { NextResponse } from 'next/server'
import { z } from 'zod'

import { AI_LIMITS } from '@/lib/ai/config'
import {
  aiErrorMessage,
  getApiUser,
  getOwnedProject,
  jsonError,
  notFoundResponse,
  readJsonBody,
  unauthorizedResponse,
} from '@/lib/ai/guard'
import { buildProofreadPrompt } from '@/lib/ai/prompts'
import {
  locateSuggestions,
  PROOFREAD_CATEGORIES,
  type ProofreadSuggestion,
} from '@/lib/ai/suggestions'
import { claimAiUsage, getAiUsage, releaseAiUsage } from '@/lib/ai/usage'
import { aiModel } from '@/lib/ai/provider'

const suggestionsSchema = z.object({
  suggestions: z
    .array(
      z.object({
        original: z.string().describe('المقتطف الخاطئ حرفياً كما ورد في النص'),
        correction: z.string().describe('تصحيح المقتطف فقط'),
        explanation: z.string().describe('سبب التعديل في سطر عربي قصير'),
        category: z.enum(PROOFREAD_CATEGORIES),
      }),
    )
    .max(50),
})

export async function POST(request: Request) {
  const user = await getApiUser()
  if (!user) return unauthorizedResponse()

  const body = await readJsonBody(request)
  if (!body) return jsonError('طلب غير صالح.', 400)

  const project = await getOwnedProject(user.id, body.projectId)
  if (!project) return notFoundResponse()

  const text = typeof body.text === 'string' ? body.text : ''
  if (!text.trim()) return jsonError('اكتب نصاً أولاً حتى ندقّقه.', 400)
  if (text.length > AI_LIMITS.proofreadChars) {
    return jsonError(
      `التدقيق يعمل على ${AI_LIMITS.proofreadChars.toLocaleString('ar-EG')} حرف في المرة. حدّد جزءاً أقصر من النص أو قسّمه.`,
      400,
    )
  }

  const claim = await claimAiUsage(user.id)
  if (!claim.ok) {
    return jsonError(
      'وصلت حدّك اليومي من طلبات الذكاء الاصطناعي. عُد غداً أو أكمل التحرير يدوياً.',
      429,
      { usage: claim.usage, code: 'daily_limit' },
    )
  }

  try {
    const { instructions, prompt } = buildProofreadPrompt({ text, kind: project.kind })
    const { output } = await generateText({
      model: aiModel(),
      instructions,
      prompt,
      output: Output.object({
        name: 'ProofreadSuggestions',
        description: 'قائمة تصحيحات لغوية عربية مع مواضعها',
        schema: suggestionsSchema,
      }),
      maxOutputTokens: AI_LIMITS.proofreadOutputTokens,
      temperature: 0.1,
    })

    const cleaned = output.suggestions
      .map((item) => ({
        original: item.original,
        correction: item.correction,
        explanation: item.explanation.trim(),
        category: item.category,
      }))
      .filter((item) => item.original.length > 0 && item.correction.length > 0)
      .filter((item) => item.original !== item.correction)

    const positions = locateSuggestions(text, cleaned)
    const seen = new Set<string>()
    const suggestions: ProofreadSuggestion[] = []

    cleaned.forEach((item, index) => {
      const position = positions[index]
      if (position < 0) return
      const key = `${position}:${item.original}:${item.correction}`
      if (seen.has(key)) return
      seen.add(key)
      suggestions.push({
        id: randomUUID(),
        ...item,
        position,
        status: 'pending',
      })
    })

    suggestions.sort((a, b) => a.position - b.position)

    return NextResponse.json({ ok: true, suggestions, usage: claim.usage })
  } catch (error) {
    await releaseAiUsage(user.id)
    console.error('[ai/proofread]', error)
    const usage = await getAiUsage(user.id)

    if (NoObjectGeneratedError.isInstance(error)) {
      return jsonError('ما قدرنا نقرأ نتيجة التدقيق بشكل صحيح. جرّب مرة ثانية.', 502, { usage })
    }
    return jsonError(aiErrorMessage(error), 502, { usage })
  }
}
