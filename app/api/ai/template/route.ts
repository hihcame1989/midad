import { streamText } from 'ai'

import { AI_LIMITS, isTemplateKind } from '@/lib/ai/config'
import {
  getApiUser,
  getOwnedProject,
  jsonError,
  notFoundResponse,
  readJsonBody,
  unauthorizedResponse,
} from '@/lib/ai/guard'
import { buildTemplatePrompt } from '@/lib/ai/prompts'
import { aiModel } from '@/lib/ai/provider'
import { ndjsonTextStream } from '@/lib/ai/stream'
import { claimAiUsage, releaseAiUsage } from '@/lib/ai/usage'

export async function POST(request: Request) {
  const user = await getApiUser()
  if (!user) return unauthorizedResponse()

  const body = await readJsonBody(request)
  if (!body) return jsonError('طلب غير صالح.', 400)

  const project = await getOwnedProject(user.id, body.projectId)
  if (!project) return notFoundResponse()

  const rawTemplate = typeof body.template === 'string' ? body.template : ''
  if (!isTemplateKind(rawTemplate)) return jsonError('اختر قالباً صحيحاً.', 400)
  const template = rawTemplate

  const topic = typeof body.topic === 'string' ? body.topic.trim() : ''
  const audience = typeof body.audience === 'string' ? body.audience.trim() : ''
  const details = typeof body.details === 'string' ? body.details.trim() : ''

  if (topic.length < 3) return jsonError('اكتب موضوعاً قصيراً للمسودة (٣ أحرف على الأقل).', 400)
  if (topic.length > AI_LIMITS.templateTopicChars)
    return jsonError('الموضوع أطول من الحد المسموح.', 400)
  if (audience.length > AI_LIMITS.templateAudienceChars)
    return jsonError('وصف الجمهور أطول من الحد المسموح.', 400)
  if (details.length > AI_LIMITS.templateDetailsChars)
    return jsonError('التفاصيل الإضافية أطول من الحد المسموح.', 400)

  const claim = await claimAiUsage(user.id)
  if (!claim.ok) {
    return jsonError(
      'وصلت حدّك اليومي من طلبات الذكاء الاصطناعي. عُد غداً أو أكمل التحرير يدوياً.',
      429,
      { usage: claim.usage, code: 'daily_limit' },
    )
  }

  const { instructions, prompt } = buildTemplatePrompt({ template, topic, audience, details })

  let providerError: unknown = null
  const result = streamText({
    model: aiModel(),
    instructions,
    prompt,
    maxOutputTokens: AI_LIMITS.templateOutputTokens,
    temperature: 0.6,
    abortSignal: request.signal,
    onError: ({ error }) => {
      providerError = error
      console.error('[ai/template]', error)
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
