'use client'

import { useState, type FormEvent } from 'react'
import { PenLine, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { fieldClassName, labelClassName } from '@/components/ui/form-styles'
import { AI_LIMITS } from '@/lib/ai/config'
import type { VoiceSampleDto } from '@/lib/ai/voice'
import { cn } from '@/lib/utils'

import { AiError, AiSpinner } from './ai-bits'

type VoicePanelProps = {
  samples: VoiceSampleDto[]
  onChange: (samples: VoiceSampleDto[]) => void
}

export function VoicePanel({ samples, onChange }: VoicePanelProps) {
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const atLimit = samples.length >= AI_LIMITS.voiceSamplesMax
  const tooLong = draft.length > AI_LIMITS.voiceSampleChars
  const canSave = draft.trim().length >= 20 && !tooLong && !saving && !atLimit

  async function addSample(event: FormEvent) {
    event.preventDefault()
    if (!canSave) return
    setSaving(true)
    setError(null)
    try {
      const response = await fetch('/api/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: draft.trim() }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data?.ok || !data.sample) {
        setError(data?.error ?? 'تعذّر حفظ النموذج. جرّب مرة ثانية.')
        return
      }
      onChange([data.sample as VoiceSampleDto, ...samples])
      setDraft('')
    } catch {
      setError('تعذّر الاتصال بالخدمة. تحقّق من اتصالك وجرّب مرة ثانية.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteSample(id: string) {
    const confirmed = window.confirm('نحذف هذا النموذج من صوتك؟')
    if (!confirmed) return
    setDeletingId(id)
    setError(null)
    try {
      const response = await fetch(`/api/voice/${id}`, { method: 'DELETE' })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data?.ok) {
        setError(data?.error ?? 'تعذّر حذف النموذج. جرّب مرة ثانية.')
        return
      }
      onChange(samples.filter((sample) => sample.id !== id))
    } catch {
      setError('تعذّر الاتصال بالخدمة. جرّب مرة ثانية.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        احفظ فقرات من كتابتك، وسيحلّل مِداد أسلوبك في إعادة الصياغة لتشبه النتيجة كتابتك أنت.
      </p>

      {samples.length > 0 ? (
        <ul className="flex flex-col gap-2.5">
          {samples.map((sample, index) => (
            <li
              key={sample.id}
              className="rounded-2xl border border-border bg-background p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-primary">
                  نموذج {index + 1}
                </span>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  onClick={() => void deleteSample(sample.id)}
                  disabled={deletingId === sample.id}
                  aria-label={`احذف النموذج ${index + 1}`}
                  className="rounded-lg text-muted-foreground hover:text-destructive"
                >
                  {deletingId === sample.id ? (
                    <AiSpinner className="size-3.5" />
                  ) : (
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  )}
                </Button>
              </div>
              <p className="mt-1 line-clamp-4 text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
                {sample.content}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-6 text-center">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <PenLine className="size-5" aria-hidden="true" />
          </span>
          <p className="text-sm font-medium text-foreground">ما عندك نماذج صوت بعد</p>
          <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
            أضف فقرة أو فقرتين كتبتهما أنت، وبعدها فعّل «اكتب بأسلوبي» في تبويب الصياغة.
          </p>
        </div>
      )}

      <form onSubmit={(event) => void addSample(event)} className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="voice-sample" className={labelClassName}>
            أضف نموذجاً
          </label>
          <span
            className={cn(
              'text-xs text-muted-foreground',
              tooLong && 'font-medium text-destructive',
            )}
          >
            {draft.length.toLocaleString('ar')} / {AI_LIMITS.voiceSampleChars.toLocaleString('ar')}
          </span>
        </div>
        <textarea
          id="voice-sample"
          name="content"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={4}
          disabled={atLimit || saving}
          placeholder="ألصق هنا فقرة كتبتها بنفسك…"
          className={`${fieldClassName} min-h-28 resize-y leading-relaxed`}
        />

        {error ? <AiError message={error} /> : null}

        {atLimit ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            وصلت الحد الأقصى ({AI_LIMITS.voiceSamplesMax.toLocaleString('ar')} نماذج). احذف نموذجاً قديماً لتضيف غيره.
          </p>
        ) : (
          <Button
            type="submit"
            size="lg"
            disabled={!canSave}
            className="h-11 w-full rounded-xl px-5 text-sm font-semibold"
          >
            {saving ? <AiSpinner /> : <PenLine className="size-4" aria-hidden="true" />}
            {saving ? 'جارٍ الحفظ…' : 'أضف نموذجي'}
          </Button>
        )}
        {!atLimit && draft.length > 0 && draft.trim().length < 20 ? (
          <p className="text-xs text-muted-foreground">النموذج يحتاج ٢٠ حرفاً على الأقل.</p>
        ) : null}
      </form>
    </div>
  )
}
