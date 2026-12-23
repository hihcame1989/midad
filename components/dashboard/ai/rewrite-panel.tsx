'use client'

import { useEffect, useRef, useState } from 'react'
import { RefreshCw, Square } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { readAiStream, type AiUsage } from '@/lib/ai/client'
import { AI_LIMITS, REWRITE_TONES, type RewriteTone } from '@/lib/ai/config'
import { countWords } from '@/lib/projects'
import { cn } from '@/lib/utils'

import { AiError, AiSpinner, ScopePill } from './ai-bits'

type RewritePanelProps = {
  projectId: string
  content: string
  selection: { start: number; end: number }
  voiceCount: number
  limitReached: boolean
  onApplyContent: (nextContent: string) => void
  onUsage: (usage: AiUsage) => void
  onRefreshUsage: () => void
}

type Status = 'idle' | 'streaming' | 'done' | 'error'

type RewriteTarget = {
  start: number
  end: number
  text: string
  label: string
}

export function RewritePanel({
  projectId,
  content,
  selection,
  voiceCount,
  limitReached,
  onApplyContent,
  onUsage,
  onRefreshUsage,
}: RewritePanelProps) {
  const [tone, setTone] = useState<RewriteTone>('formal')
  const [useVoice, setUseVoice] = useState(voiceCount > 0)
  const [status, setStatus] = useState<Status>('idle')
  const [target, setTarget] = useState<RewriteTarget | null>(null)
  const [result, setResult] = useState('')
  const [error, setError] = useState<string | null>(null)
  const controllerRef = useRef<AbortController | null>(null)
  const runIdRef = useRef(0)

  useEffect(() => {
    return () => controllerRef.current?.abort()
  }, [])

  const selectedText = content.slice(selection.start, selection.end)
  const hasSelection = selectedText.trim().length > 0
  const scopeText = hasSelection ? selectedText : content
  const scopeLabel = hasSelection
    ? `النص المحدد · ${countWords(selectedText).toLocaleString('ar')} كلمة`
    : `النص كامل · ${countWords(content).toLocaleString('ar')} كلمة`

  const toneHint = REWRITE_TONES.find((item) => item.value === tone)?.hint ?? ''

  function reset() {
    controllerRef.current?.abort()
    runIdRef.current += 1
    setStatus('idle')
    setTarget(null)
    setResult('')
    setError(null)
  }

  async function runRewrite() {
    if (!scopeText.trim()) {
      setStatus('error')
      setError('حدّد نصاً أو اكتب شيئاً حتى نعيد صياغته.')
      return
    }
    if (scopeText.length > AI_LIMITS.rewriteChars) {
      setStatus('error')
      setError(
        `إعادة الصياغة تعمل على ${AI_LIMITS.rewriteChars.toLocaleString('ar')} حرف في المرة. حدّد جزءاً أقصر من النص.`,
      )
      return
    }

    const snapshot: RewriteTarget = {
      start: hasSelection ? selection.start : 0,
      end: hasSelection ? selection.end : content.length,
      text: scopeText,
      label: scopeLabel,
    }

    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    const runId = ++runIdRef.current

    setTarget(snapshot)
    setResult('')
    setError(null)
    setStatus('streaming')

    try {
      const response = await fetch('/api/ai/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          text: snapshot.text,
          tone,
          useVoice: useVoice && voiceCount > 0,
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
          setError('ما وصل نص من الخدمة. جرّب مرة ثانية.')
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

  function stopRewrite() {
    runIdRef.current += 1
    controllerRef.current?.abort()
    setStatus('idle')
    setTarget(null)
    setResult('')
    setError(null)
  }

  function applyRewrite() {
    if (!target || !result.trim()) return
    if (content.slice(target.start, target.end) !== target.text) {
      setStatus('error')
      setError('تغيّر النص أثناء التوليد. أعد الصياغة مرة ثانية.')
      return
    }

    const next = content.slice(0, target.start) + result.trim() + content.slice(target.end)
    onApplyContent(next)
    setStatus('idle')
    setTarget(null)
    setResult('')
    setError(null)
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        أعد كتابة النص المحدد أو المشروع كاملاً بنبرة تختارها، وشاهد النتيجة قبل اعتمادها.
      </p>

      {status === 'idle' ? (
        <>
          <ScopePill label={scopeLabel} />

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-foreground">النبرة</legend>
            <div className="grid grid-cols-2 gap-2">
              {REWRITE_TONES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={tone === item.value}
                  onClick={() => setTone(item.value)}
                  className={cn(
                    'rounded-xl border px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    tone === item.value
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-foreground hover:bg-muted',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">{toneHint}</p>
          </fieldset>

          {voiceCount > 0 ? (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-background px-3.5 py-3">
              <input
                type="checkbox"
                checked={useVoice}
                onChange={(event) => setUseVoice(event.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
              />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">اكتب بأسلوبي</span>
                <span className="text-xs leading-relaxed text-muted-foreground">
                  يستخدم {voiceCount.toLocaleString('ar')} من نماذج صوتك عند إعادة الصياغة.
                </span>
              </span>
            </label>
          ) : (
            <p className="rounded-xl border border-dashed border-border px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
              تبغى النتيجة بنفس أسلوبك؟ احفظ نماذج من كتابتك في تبويب «صوتي» ثم فعّل «اكتب بأسلوبي».
            </p>
          )}

          <Button
            type="button"
            size="lg"
            onClick={() => void runRewrite()}
            disabled={limitReached || !content.trim()}
            className="h-11 w-full rounded-xl px-5 text-sm font-semibold"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            أعد الصياغة
          </Button>

          {limitReached ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              وصلت حدّك اليومي من طلبات الذكاء الاصطناعي. عُد غداً أو أكمل التحرير يدوياً.
            </p>
          ) : null}
        </>
      ) : (
        <>
          {target ? <ScopePill label={`${target.label} · ${REWRITE_TONES.find((item) => item.value === tone)?.label ?? ''}`} /> : null}

          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold text-muted-foreground">قبل</p>
            <div className="max-h-36 overflow-y-auto rounded-xl border border-border bg-muted/60 p-3 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
              {target?.text}
            </div>
            <p className="text-xs font-semibold text-primary">بعد</p>
            <div
              aria-busy={status === 'streaming'}
              className="max-h-64 min-h-24 overflow-y-auto rounded-xl border border-primary/25 bg-primary/[0.04] p-3 text-sm leading-relaxed whitespace-pre-wrap text-foreground"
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
              ? 'جارٍ إعادة الصياغة…'
              : status === 'done'
                ? 'جاهز. راجع النتيجة ثم اعتمدها أو تجاهلها.'
                : ''}
          </p>

          {status === 'error' && error ? <AiError message={error} /> : null}

          {status === 'streaming' ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={stopRewrite}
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
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="lg"
                onClick={applyRewrite}
                className="h-11 flex-1 rounded-xl px-5 text-sm font-semibold"
              >
                اعتماد التعديل
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={reset}
                className="h-11 rounded-xl px-5 text-sm font-semibold"
              >
                تجاهل
              </Button>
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

          {status === 'done' ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              «اعتماد التعديل» يستبدل {target && target.start === 0 && target.end >= content.length ? 'النص كاملاً' : 'الجزء المحدد فقط'}، وتقدر تتراجع بعدها من زر «تراجع» عند المحرّر.
            </p>
          ) : null}
        </>
      )}
    </div>
  )
}
