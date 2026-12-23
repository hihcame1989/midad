'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, SpellCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { AiUsage } from '@/lib/ai/client'
import { AI_LIMITS } from '@/lib/ai/config'
import {
  acceptAllSuggestions,
  acceptSuggestion,
  PROOFREAD_CATEGORY_LABELS,
  shiftSuggestion,
  type ProofreadSuggestion,
} from '@/lib/ai/suggestions'
import { countWords } from '@/lib/projects'
import { cn } from '@/lib/utils'

import { AiError, AiSpinner, ScopePill } from './ai-bits'

type ProofreadPanelProps = {
  projectId: string
  content: string
  selection: { start: number; end: number }
  manualEditToken: number
  limitReached: boolean
  onApplyContent: (nextContent: string) => void
  onUsage: (usage: AiUsage) => void
  onRefreshUsage: () => void
}

type Status = 'idle' | 'loading' | 'done' | 'error'

export function ProofreadPanel({
  projectId,
  content,
  selection,
  manualEditToken,
  limitReached,
  onApplyContent,
  onUsage,
  onRefreshUsage,
}: ProofreadPanelProps) {
  const [status, setStatus] = useState<Status>('idle')
  const [suggestions, setSuggestions] = useState<ProofreadSuggestion[]>([])
  const [error, setError] = useState<string | null>(null)
  const requestIdRef = useRef(0)
  const lastManualToken = useRef(manualEditToken)

  // Manual typing makes previous suggestions stale, so drop them.
  useEffect(() => {
    if (manualEditToken === lastManualToken.current) return
    lastManualToken.current = manualEditToken
    requestIdRef.current += 1
    setStatus('idle')
    setSuggestions([])
    setError(null)
  }, [manualEditToken])

  const selectedText = content.slice(selection.start, selection.end)
  const hasSelection = selectedText.trim().length > 0
  const targetText = hasSelection ? selectedText : content
  const targetLabel = hasSelection
    ? `سيدقّق المحدد · ${countWords(selectedText).toLocaleString('ar')} كلمة`
    : `سيدقّق النص كاملاً · ${countWords(content).toLocaleString('ar')} كلمة`

  async function runProofread() {
    if (!targetText.trim()) {
      setStatus('error')
      setError('اكتب نصاً أولاً حتى ندقّقه.')
      return
    }
    if (targetText.length > AI_LIMITS.proofreadChars) {
      setStatus('error')
      setError(
        `التدقيق يعمل على ${AI_LIMITS.proofreadChars.toLocaleString('ar')} حرف في المرة. حدّد جزءاً أقصر من النص.`,
      )
      return
    }

    const requestId = ++requestIdRef.current
    const offset = hasSelection ? selection.start : 0
    setStatus('loading')
    setError(null)
    setSuggestions([])

    try {
      const response = await fetch('/api/ai/proofread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, text: targetText }),
      })
      const data = await response.json().catch(() => null)
      if (requestId !== requestIdRef.current) return

      if (data?.usage) onUsage(data.usage)

      if (!response.ok || !data?.ok) {
        setStatus('error')
        setError(data?.error ?? 'ما قدرنا نكمل التدقيق الآن. جرّب مرة ثانية.')
        if (response.status >= 500) onRefreshUsage()
        return
      }

      const list: ProofreadSuggestion[] = (data.suggestions ?? []).map((item: ProofreadSuggestion) => ({
        ...item,
        position: item.position >= 0 ? item.position + offset : -1,
      }))
      setSuggestions(list)
      setStatus('done')
    } catch {
      if (requestId !== requestIdRef.current) return
      setStatus('error')
      setError('تعذّر الاتصال بالخدمة. تحقّق من اتصالك وجرّب مرة ثانية.')
      onRefreshUsage()
    }
  }

  function acceptOne(id: string) {
    const target = suggestions.find((item) => item.id === id)
    if (!target || target.status !== 'pending') return

    const applied = acceptSuggestion(content, target)
    if (!applied) {
      setSuggestions((prev) => prev.map((item) => (item.id === id ? { ...item, status: 'stale' } : item)))
      return
    }

    onApplyContent(applied.content)
    setSuggestions((prev) =>
      prev.map((item) => {
        if (item.id === id) return { ...item, status: 'accepted' }
        return shiftSuggestion(item, applied.appliedAt, target.original.length, applied.delta)
      }),
    )
  }

  function rejectOne(id: string) {
    setSuggestions((prev) =>
      prev.map((item) => (item.id === id && item.status === 'pending' ? { ...item, status: 'rejected' } : item)),
    )
  }

  function acceptAll() {
    const result = acceptAllSuggestions(content, suggestions)
    if (result.acceptedIds.length === 0 && result.staleIds.length === 0) return

    if (result.acceptedIds.length > 0) onApplyContent(result.content)
    setSuggestions((prev) =>
      prev.map((item) => {
        if (result.acceptedIds.includes(item.id)) return { ...item, status: 'accepted' }
        if (result.staleIds.includes(item.id)) return { ...item, status: 'stale' }
        return item
      }),
    )
  }

  const pending = suggestions.filter((item) => item.status === 'pending')
  const acceptedCount = suggestions.filter((item) => item.status === 'accepted').length
  const allResolved = suggestions.length > 0 && pending.length === 0

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        يصحّح الإملاء والنحو وعلامات الترقيم، ويعرض كل تعديل على حدة. أنت من يقرّر ما يُقبل.
      </p>

      <ScopePill label={targetLabel} />

      <Button
        type="button"
        size="lg"
        onClick={() => void runProofread()}
        disabled={status === 'loading' || limitReached || !content.trim()}
        className="h-11 w-full rounded-xl px-5 text-sm font-semibold"
      >
        {status === 'loading' ? <AiSpinner /> : <SpellCheck className="size-4" aria-hidden="true" />}
        {status === 'loading' ? 'جارٍ التدقيق…' : status === 'done' ? 'دقّق مرة ثانية' : 'دقّق النص'}
      </Button>

      {limitReached ? (
        <p className="text-xs leading-relaxed text-muted-foreground">
          وصلت حدّك اليومي من طلبات الذكاء الاصطناعي. عُد غداً أو أكمل التحرير يدوياً.
        </p>
      ) : null}

      {status === 'error' && error ? <AiError message={error} /> : null}

      {status === 'done' && suggestions.length === 0 ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-primary/20 bg-primary/5 px-3.5 py-3 text-sm leading-relaxed">
          <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-foreground">
            ما لقينا أخطاء لغوية في هذا الجزء. النص سليم.
          </p>
        </div>
      ) : null}

      {suggestions.length > 0 ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-foreground">
              الاقتراحات{' '}
              <span className="font-normal text-muted-foreground">
                ({suggestions.length.toLocaleString('ar')})
              </span>
              {acceptedCount > 0 ? (
                <span className="ms-2 text-xs font-normal text-primary">
                  قُبل منها {acceptedCount.toLocaleString('ar')}
                </span>
              ) : null}
            </p>
            {pending.length > 0 ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={acceptAll}
                className="rounded-lg"
              >
                قبول الكل
              </Button>
            ) : null}
          </div>

          <ul className="flex flex-col gap-2.5">
            {suggestions.map((item) => (
              <li
                key={item.id}
                className={cn(
                  'rounded-2xl border border-border bg-background p-3.5',
                  item.status === 'rejected' && 'opacity-60',
                  item.status === 'stale' && 'border-accent/30',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                    {PROOFREAD_CATEGORY_LABELS[item.category] ?? 'لغوي'}
                  </span>
                  {item.status === 'accepted' ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                      <Check className="size-3" aria-hidden="true" />
                      تم القبول
                    </span>
                  ) : item.status === 'rejected' ? (
                    <span className="text-[11px] font-medium text-muted-foreground">مرفوض</span>
                  ) : item.status === 'stale' ? (
                    <span className="text-[11px] font-medium text-accent">لم يُطبّق</span>
                  ) : null}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[15px] font-medium leading-relaxed">
                  <span
                    className={cn(
                      'rounded-md px-1.5 py-0.5',
                      item.status === 'accepted'
                        ? 'text-muted-foreground line-through decoration-accent/70 decoration-2'
                        : 'bg-accent/10 text-foreground/75 line-through decoration-accent decoration-[1.5px]',
                    )}
                  >
                    {item.original}
                  </span>
                  <ArrowLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span
                    className={cn(
                      item.status === 'accepted'
                        ? 'tok-fix'
                        : 'font-semibold text-primary',
                      item.status === 'rejected' && 'text-muted-foreground',
                    )}
                  >
                    {item.correction}
                  </span>
                </div>

                {item.explanation ? (
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{item.explanation}</p>
                ) : null}

                {item.status === 'pending' ? (
                  <div className="mt-3 flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => acceptOne(item.id)}
                      className="rounded-lg"
                    >
                      قبول
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => rejectOne(item.id)}
                      className="rounded-lg"
                    >
                      رفض
                    </Button>
                  </div>
                ) : null}

                {item.status === 'stale' ? (
                  <p className="mt-2 text-xs font-medium text-accent">
                    تغيّر النص قبل التطبيق. دقّق من جديد ليظهر هذا الموضع.
                  </p>
                ) : null}
              </li>
            ))}
          </ul>

          {allResolved ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              خلصت الاقتراحات. تقدر تدقّق مرة ثانية، أو ترجع بآخر تعديل من زر «تراجع» عند المحرّر.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
