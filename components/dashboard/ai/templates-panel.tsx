'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { LayoutTemplate, Square } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { fieldClassName, labelClassName } from '@/components/ui/form-styles'
import { readAiStream, type AiUsage } from '@/lib/ai/client'
import {
  AI_LIMITS,
  isTemplateKind,
  TEMPLATE_KINDS,
  type TemplateKind,
} from '@/lib/ai/config'
import { cn } from '@/lib/utils'

import { AiError, AiSpinner, ScopePill } from './ai-bits'

type TemplatesPanelProps = {
  projectId: string
  projectTitle: string
  initialKind: string
  content: string
  limitReached: boolean
  onApplyContent: (nextContent: string) => void
  onUsage: (usage: AiUsage) => void
  onRefreshUsage: () => void
}

type Status = 'idle' | 'streaming' | 'done' | 'error'

export function TemplatesPanel({
  projectId,
  projectTitle,
  initialKind,
  content,
  limitReached,
  onApplyContent,
  onUsage,
  onRefreshUsage,
}: TemplatesPanelProps) {
  const [template, setTemplate] = useState<TemplateKind>(
    isTemplateKind(initialKind) ? initialKind : 'article',
  )
  const [topic, setTopic] = useState(projectTitle)
  const [audience, setAudience] = useState('')
  const [details, setDetails] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [result, setResult] = useState('')
  const [error, setError] = useState<string | null>(null)
  const controllerRef = useRef<AbortController | null>(null)
  const runIdRef = useRef(0)

  useEffect(() => {
    return () => controllerRef.current?.abort()
  }, [])

  const templateInfo = TEMPLATE_KINDS.find((item) => item.value === template)
  const hasContent = content.trim().length > 0

  function reset() {
    controllerRef.current?.abort()
    runIdRef.current += 1
    setStatus('idle')
    setResult('')
    setError(null)
  }

  async function runDraft(event?: FormEvent) {
    event?.preventDefault()
    if (topic.trim().length < 3) {
      setStatus('error')
      setError('اكتب موضوعاً قصيراً للمسودة (٣ أحرف على الأقل).')
      return
    }

    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    const runId = ++runIdRef.current

    setResult('')
    setError(null)
    setStatus('streaming')

    try {
      const response = await fetch('/api/ai/template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          template,
          topic: topic.trim(),
          audience: audience.trim(),
          details: details.trim(),
        }),
        signal: controller.signal,
      })

      const outcome = await readAiStream(response, {
        onMeta: (usage) => onUsage(usage),
        onDelta: (text) => setResult((prev) => prev + text),
      })
      if (runId !== runIdRef.current) return

      if (outcome.ok) {
        if (!outcome.text.trim()) {
          setStatus('error')
          setError('ما وصلت مسودة من الخدمة. جرّب مرة ثانية.')
          onRefreshUsage()
          return
        }
        setResult(outcome.text)
        setStatus('done')
      } else {
        setStatus('error')
        setError(outcome.error)
        onRefreshUsage()
      }
    } catch {
      if (runId !== runIdRef.current) return
      setStatus('error')
      setError('تعذّر الاتصال بالخدمة. تحقّق من اتصالك وجرّب مرة ثانية.')
      onRefreshUsage()
    }
  }

  function applyAppend() {
    const draft = result.trim()
    if (!draft) return
    const base = content.replace(/\s+$/, '')
    onApplyContent(base ? `${base}\n\n${draft}` : draft)
    reset()
  }

  function applyReplace() {
    const draft = result.trim()
    if (!draft) return
    if (hasContent) {
      const confirmed = window.confirm(
        'سيستبدل هذا نص المشروع الحالي. تقدر تتراجع بعدها من زر «تراجع» عند المحرّر. نكمل؟',
      )
      if (!confirmed) return
    }
    onApplyContent(draft)
    reset()
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        اختر قالباً، اكتب سطراً عن الموضوع، وسنبني لك مسودة أولى تعدّل عليها.
      </p>

      {status === 'idle' || (status === 'error' && !result) ? (
        <form onSubmit={(event) => void runDraft(event)} className="flex flex-col gap-4">
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-foreground">القالب</legend>
            <div className="flex flex-wrap gap-2">
              {TEMPLATE_KINDS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={template === item.value}
                  onClick={() => setTemplate(item.value)}
                  className={cn(
                    'rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    template === item.value
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-foreground hover:bg-muted',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {templateInfo ? (
              <p className="text-xs leading-relaxed text-muted-foreground">{templateInfo.hint}</p>
            ) : null}
          </fieldset>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="template-topic" className={labelClassName}>
              موضوع المسودة
            </label>
            <input
              id="template-topic"
              name="topic"
              required
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              maxLength={AI_LIMITS.templateTopicChars}
              placeholder="مثلاً: أثر العمل الحر على الاقتصاد المحلي"
              className={fieldClassName}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="template-audience" className={labelClassName}>
              الجمهور <span className="font-normal text-muted-foreground">(اختياري)</span>
            </label>
            <input
              id="template-audience"
              name="audience"
              value={audience}
              onChange={(event) => setAudience(event.target.value)}
              maxLength={AI_LIMITS.templateAudienceChars}
              placeholder="طلاب جامعات، عملاء، جمهور عام…"
              className={fieldClassName}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="template-details" className={labelClassName}>
              نقاط تريد تضمينها <span className="font-normal text-muted-foreground">(اختياري)</span>
            </label>
            <textarea
              id="template-details"
              name="details"
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              maxLength={AI_LIMITS.templateDetailsChars}
              rows={3}
              placeholder="أفكار، أمثلة، أرقام، أو أي شيء تريد أن تذكره المسودة."
              className={`${fieldClassName} resize-y leading-relaxed`}
            />
          </div>

          {status === 'error' && error ? <AiError message={error} /> : null}

          <Button
            type="submit"
            size="lg"
            disabled={limitReached}
            className="h-11 w-full rounded-xl px-5 text-sm font-semibold"
          >
            <LayoutTemplate className="size-4" aria-hidden="true" />
            اكتب المسودة
          </Button>

          {limitReached ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              وصلت حدّك اليومي من طلبات الذكاء الاصطناعي. عُد غداً أو أكمل التحرير يدوياً.
            </p>
          ) : null}
        </form>
      ) : (
        <>
          <ScopePill label={`${templateInfo?.label ?? 'مسودة'} · ${topic.trim() || 'بدون موضوع'}`} />

          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold text-primary">المسودة</p>
            <div
              aria-busy={status === 'streaming'}
              className="max-h-80 min-h-40 overflow-y-auto rounded-xl border border-primary/25 bg-primary/[0.04] p-3.5 text-sm leading-loose whitespace-pre-wrap text-foreground"
            >
              {result}
              {status === 'streaming' ? (
                <span
                  className="ms-0.5 inline-block h-4 w-0.5 animate-pulse bg-primary align-middle"
                  aria-hidden="true"
                />
              ) : null}
            </div>
          </div>

          <p aria-live="polite" className="text-xs leading-relaxed text-muted-foreground">
            {status === 'streaming'
              ? 'جارٍ كتابة المسودة…'
              : status === 'done'
                ? 'جاهز. أضفها لمشروعك أو تجاهلها.'
                : ''}
          </p>

          {status === 'error' && error ? <AiError message={error} /> : null}

          {status === 'streaming' ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={reset}
                className="h-11 flex-1 rounded-xl px-5 text-sm font-semibold"
              >
                <Square className="size-3.5" aria-hidden="true" />
                إيقاف التوليد
              </Button>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <AiSpinner className="size-3.5" />
                يكتب…
              </span>
            </div>
          ) : null}

          {status === 'done' ? (
            <div className="flex flex-col gap-2">
              {hasContent ? (
                <>
                  <Button
                    type="button"
                    size="lg"
                    onClick={applyAppend}
                    className="h-11 w-full rounded-xl px-5 text-sm font-semibold"
                  >
                    أضفها لنهاية النص
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="lg"
                      variant="outline"
                      onClick={applyReplace}
                      className="h-11 flex-1 rounded-xl px-5 text-sm font-semibold"
                    >
                      استبدل النص الحالي
                    </Button>
                    <Button
                      type="button"
                      size="lg"
                      variant="ghost"
                      onClick={reset}
                      className="h-11 rounded-xl px-5 text-sm font-semibold"
                    >
                      تجاهل
                    </Button>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="lg"
                    onClick={applyReplace}
                    className="h-11 flex-1 rounded-xl px-5 text-sm font-semibold"
                  >
                    استخدم المسودة في المشروع
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    variant="ghost"
                    onClick={reset}
                    className="h-11 rounded-xl px-5 text-sm font-semibold"
                  >
                    تجاهل
                  </Button>
                </div>
              )}
            </div>
          ) : null}

          {status === 'error' ? (
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={reset}
              className="h-11 w-full rounded-xl px-5 text-sm font-semibold"
            >
              رجوع للنموذج
            </Button>
          ) : null}
        </>
      )}
    </div>
  )
}
