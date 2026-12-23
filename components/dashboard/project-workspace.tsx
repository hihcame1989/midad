'use client'

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  LayoutTemplate,
  Quote,
  RefreshCw,
  Save,
  Sparkles,
  SpellCheck,
  Trash2,
  Undo2,
} from 'lucide-react'

import { ProofreadPanel } from '@/components/dashboard/ai/proofread-panel'
import { RewritePanel } from '@/components/dashboard/ai/rewrite-panel'
import { TemplatesPanel } from '@/components/dashboard/ai/templates-panel'
import { VoicePanel } from '@/components/dashboard/ai/voice-panel'
import { deleteProject, saveProject } from '@/app/dashboard/actions'
import { Button } from '@/components/ui/button'
import { fieldClassName, labelClassName } from '@/components/ui/form-styles'
import { fetchAiUsage, type AiUsage } from '@/lib/ai/client'
import type { VoiceSampleDto } from '@/lib/ai/voice'
import { countWords, PROJECT_KINDS, PROJECT_LIMITS } from '@/lib/projects'
import { cn } from '@/lib/utils'

type WorkspaceProject = {
  id: string
  title: string
  kind: string
  description: string
  content: string
  updatedAtLabel: string
}

type Draft = {
  title: string
  kind: string
  description: string
  content: string
}

type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error'

type ToolTab = 'proofread' | 'rewrite' | 'templates' | 'voice'

const TOOL_TABS: Array<{ value: ToolTab; label: string; icon: typeof SpellCheck }> = [
  { value: 'proofread', label: 'تدقيق', icon: SpellCheck },
  { value: 'rewrite', label: 'صياغة', icon: RefreshCw },
  { value: 'templates', label: 'قوالب', icon: LayoutTemplate },
  { value: 'voice', label: 'صوتي', icon: Quote },
]

const AUTOSAVE_DELAY_MS = 1200

function timeLabel(iso: string) {
  return new Intl.DateTimeFormat('ar', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}

function sameDraft(a: Draft, b: Draft) {
  return (
    a.title === b.title &&
    a.kind === b.kind &&
    a.description === b.description &&
    a.content === b.content
  )
}

export function ProjectWorkspace({
  project,
  voiceSamples: initialVoiceSamples,
  usage: initialUsage,
}: {
  project: WorkspaceProject
  voiceSamples: VoiceSampleDto[]
  usage: AiUsage
}) {
  const [draft, setDraft] = useState<Draft>({
    title: project.title,
    kind: project.kind,
    description: project.description,
    content: project.content,
  })
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [undoStack, setUndoStack] = useState<string[]>([])
  const [selection, setSelection] = useState({ start: 0, end: 0 })
  const [manualEditToken, setManualEditToken] = useState(0)
  const [tab, setTab] = useState<ToolTab>('proofread')
  const [voiceSamples, setVoiceSamples] = useState<VoiceSampleDto[]>(initialVoiceSamples)
  const [usage, setUsage] = useState<AiUsage>(initialUsage)
  const [deleting, setDeleting] = useState(false)

  const draftRef = useRef(draft)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const saveTokenRef = useRef(0)
  const contentRef = useRef<HTMLTextAreaElement>(null)

  const setDraftFields = useCallback((patch: Partial<Draft>) => {
    const next = { ...draftRef.current, ...patch }
    draftRef.current = next
    setDraft(next)
  }, [])

  const persist = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }

    const token = ++saveTokenRef.current
    const snapshot = { ...draftRef.current }
    setSaveStatus('saving')
    setSaveError(null)

    try {
      const result = await saveProject({ projectId: project.id, ...snapshot })
      if (token !== saveTokenRef.current) return

      if (result.status === 'saved' && result.savedAt) {
        setSavedAt(result.savedAt)
        // Another edit landed while this save was in flight.
        setSaveStatus(sameDraft(snapshot, draftRef.current) ? 'saved' : 'dirty')
      } else {
        setSaveStatus('error')
        setSaveError(result.message ?? 'تعذّر الحفظ. جرّب مرة ثانية.')
      }
    } catch {
      if (token !== saveTokenRef.current) return
      setSaveStatus('error')
      setSaveError('تعذّر الحفظ. تأكد من اتصالك بالإنترنت وأعد المحاولة.')
    }
  }, [project.id])

  const queueSave = useCallback(() => {
    setSaveStatus('dirty')
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      void persist()
    }, AUTOSAVE_DELAY_MS)
  }, [persist])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void persist()
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [persist])

  const refreshUsage = useCallback(async () => {
    const next = await fetchAiUsage()
    if (next) setUsage(next)
  }, [])

  const handleUsage = useCallback((next: AiUsage) => setUsage(next), [])

  /** Every AI change lands here: snapshot the old text for undo, then autosave. */
  const applyAiContent = useCallback(
    (nextContent: string) => {
      const previous = draftRef.current.content
      if (nextContent === previous) return
      setUndoStack((stack) => [...stack, previous].slice(-30))
      setDraftFields({ content: nextContent })
      setSelection({ start: 0, end: 0 })
      queueSave()
    },
    [queueSave, setDraftFields],
  )

  function undoLastAiChange() {
    const last = undoStack[undoStack.length - 1]
    if (last === undefined) return
    setUndoStack((stack) => stack.slice(0, -1))
    setDraftFields({ content: last })
    setSelection({ start: 0, end: 0 })
    queueSave()
  }

  function syncSelection() {
    const textarea = contentRef.current
    if (!textarea) return
    setSelection({
      start: Math.min(textarea.selectionStart ?? 0, textarea.value.length),
      end: Math.min(textarea.selectionEnd ?? 0, textarea.value.length),
    })
  }

  function handleContentChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const next = event.target.value
    setDraftFields({ content: next })
    setManualEditToken((token) => token + 1)
    setUndoStack([])
    setSelection({
      start: event.target.selectionStart ?? 0,
      end: event.target.selectionEnd ?? 0,
    })
    queueSave()
  }

  function handleTitleChange(event: ChangeEvent<HTMLInputElement>) {
    setDraftFields({ title: event.target.value })
    queueSave()
  }

  function handleDescriptionChange(event: ChangeEvent<HTMLInputElement>) {
    setDraftFields({ description: event.target.value })
    queueSave()
  }

  function handleKindChange(event: ChangeEvent<HTMLSelectElement>) {
    setDraftFields({ kind: event.target.value })
    queueSave()
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void persist()
  }

  async function handleDelete() {
    const confirmed = window.confirm('نحذف المشروع نهائياً؟ ما في رجعة بعد الحذف.')
    if (!confirmed) return
    if (timerRef.current) clearTimeout(timerRef.current)
    saveTokenRef.current += 1
    setDeleting(true)
    try {
      await deleteProject(project.id)
    } finally {
      setDeleting(false)
    }
  }

  const selectedText = draft.content.slice(selection.start, selection.end)
  const selectedWords = countWords(selectedText)
  const limitReached = usage.remaining <= 0

  const saveMessage = (() => {
    if (saveStatus === 'dirty') return 'تغييرات غير محفوظة…'
    if (saveStatus === 'saving') return 'جارٍ الحفظ…'
    if (saveStatus === 'error') return 'تعذّر الحفظ'
    if (saveStatus === 'saved') {
      return savedAt ? `تم الحفظ ${timeLabel(savedAt)}` : `محفوظ · آخر تعديل ${project.updatedAtLabel}`
    }
    return `الحفظ تلقائي · آخر تعديل ${project.updatedAtLabel}`
  })()

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/dashboard"
        className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ArrowRight className="size-4" aria-hidden="true" />
        كل المشاريع
      </Link>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-6 rounded-3xl border border-border bg-card p-6 shadow-[0_30px_70px_-45px_var(--card-shadow)] sm:p-8">
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="project-title" className={labelClassName}>
                  عنوان المشروع
                </label>
                <span className="text-xs text-muted-foreground">
                  آخر تعديل: {project.updatedAtLabel}
                </span>
              </div>
              <input
                id="project-title"
                name="title"
                required
                maxLength={PROJECT_LIMITS.title}
                value={draft.title}
                onChange={handleTitleChange}
                className={`${fieldClassName} h-auto py-3 font-heading text-xl font-bold sm:text-2xl`}
              />

              <div className="grid gap-4 sm:grid-cols-[13rem_1fr]">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="project-kind" className={labelClassName}>
                    نوع النص
                  </label>
                  <select
                    id="project-kind"
                    name="kind"
                    value={draft.kind}
                    onChange={handleKindChange}
                    className={fieldClassName}
                  >
                    {PROJECT_KINDS.map((kind) => (
                      <option key={kind.value} value={kind.value}>
                        {kind.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="project-description" className={labelClassName}>
                    وصف قصير{' '}
                    <span className="font-normal text-muted-foreground">(اختياري)</span>
                  </label>
                  <input
                    id="project-description"
                    name="description"
                    maxLength={PROJECT_LIMITS.description}
                    value={draft.description}
                    onChange={handleDescriptionChange}
                    placeholder="لمن هذا النص؟ وما فكرته الرئيسية؟"
                    className={fieldClassName}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="project-content" className={labelClassName}>
                  نص المشروع
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {selectedWords > 0 ? (
                    <span className="rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent">
                      المحدد: {selectedWords.toLocaleString('ar')} كلمة
                    </span>
                  ) : null}
                  {undoStack.length > 0 ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={undoLastAiChange}
                      className="h-7 rounded-lg px-2.5 text-xs"
                    >
                      <Undo2 className="size-3.5" aria-hidden="true" />
                      تراجع عن تعديل الذكاء
                    </Button>
                  ) : null}
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                    {countWords(draft.content).toLocaleString('ar')} كلمة
                  </span>
                </div>
              </div>
              <textarea
                ref={contentRef}
                id="project-content"
                name="content"
                value={draft.content}
                onChange={handleContentChange}
                onSelect={syncSelection}
                onClick={syncSelection}
                onKeyUp={syncSelection}
                onMouseUp={syncSelection}
                maxLength={PROJECT_LIMITS.content}
                placeholder="اكتب هنا… خذ نفساً طويلاً، والباقي علينا."
                className={`${fieldClassName} min-h-[26rem] resize-y p-5 text-base leading-loose`}
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                لو حدّدت جزءاً من النص قبل استخدام أدوات التدقيق أو الصياغة، ستشتغل الأداة على المحدد فقط.
              </p>
            </div>

            {saveStatus === 'error' && saveError ? (
              <p
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed text-destructive"
              >
                {saveError}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
              <div aria-live="polite" className="text-sm">
                <span
                  className={cn(
                    saveStatus === 'saved' || saveStatus === 'idle'
                      ? 'font-medium text-primary'
                      : saveStatus === 'error'
                        ? 'font-medium text-destructive'
                        : 'text-muted-foreground',
                  )}
                >
                  {saveMessage}
                </span>
              </div>
              <Button
                type="submit"
                size="lg"
                disabled={saveStatus === 'saving'}
                className="h-11 rounded-xl px-5 text-sm font-semibold"
              >
                <Save className="size-4" aria-hidden="true" />
                حفظ الآن
              </Button>
            </div>
          </div>
        </form>

        <aside
          aria-label="أدوات الذكاء الاصطناعي"
          className="flex min-w-0 flex-col lg:sticky lg:top-6"
        >
          <div className="flex flex-col rounded-3xl border border-border bg-card shadow-[0_30px_70px_-45px_var(--card-shadow)]">
            <div className="border-b border-border p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Sparkles className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-heading text-base font-bold text-foreground">استوديو مِداد</h2>
                  <p className="text-xs text-muted-foreground">أدوات الكتابة العربية</p>
                </div>
              </div>

              <div
                role="group"
                aria-label="أدوات الذكاء الاصطناعي"
                className="mt-4 grid grid-cols-4 gap-1 rounded-xl bg-muted p-1"
              >
                {TOOL_TABS.map((item) => {
                  const Icon = item.icon
                  const active = tab === item.value
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTab(item.value)}
                      className={cn(
                        'inline-flex items-center justify-center gap-1.5 rounded-lg px-1.5 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                        active
                          ? 'bg-card text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      <Icon className="size-3.5" aria-hidden="true" />
                      {item.label}
                    </button>
                  )
                })}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span>طلبات الذكاء اليوم</span>
                <span className="font-medium text-foreground">
                  {usage.used.toLocaleString('ar')} / {usage.limit.toLocaleString('ar')}
                </span>
              </div>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-primary transition-[width]"
                  style={{
                    width: `${Math.min(100, Math.round((usage.used / Math.max(1, usage.limit)) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <div hidden={tab !== 'proofread'}>
                <ProofreadPanel
                  projectId={project.id}
                  content={draft.content}
                  selection={selection}
                  manualEditToken={manualEditToken}
                  limitReached={limitReached}
                  onApplyContent={applyAiContent}
                  onUsage={handleUsage}
                  onRefreshUsage={() => void refreshUsage()}
                />
              </div>
              <div hidden={tab !== 'rewrite'}>
                <RewritePanel
                  projectId={project.id}
                  content={draft.content}
                  selection={selection}
                  voiceCount={voiceSamples.length}
                  limitReached={limitReached}
                  onApplyContent={applyAiContent}
                  onUsage={handleUsage}
                  onRefreshUsage={() => void refreshUsage()}
                />
              </div>
              <div hidden={tab !== 'templates'}>
                <TemplatesPanel
                  projectId={project.id}
                  projectTitle={project.title}
                  initialKind={draft.kind}
                  content={draft.content}
                  limitReached={limitReached}
                  onApplyContent={applyAiContent}
                  onUsage={handleUsage}
                  onRefreshUsage={() => void refreshUsage()}
                />
              </div>
              <div hidden={tab !== 'voice'}>
                <VoicePanel samples={voiceSamples} onChange={setVoiceSamples} />
              </div>
            </div>
          </div>
        </aside>
      </div>

      <section
        aria-labelledby="danger-title"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-destructive/25 bg-destructive/5 px-5 py-4"
      >
        <div className="flex flex-col gap-0.5">
          <h2 id="danger-title" className="text-sm font-semibold text-foreground">
            حذف المشروع
          </h2>
          <p className="text-sm text-muted-foreground">الحذف نهائي ولا يمكن الرجوع عنه.</p>
        </div>
        <Button
          type="button"
          variant="destructive"
          size="lg"
          onClick={() => void handleDelete()}
          disabled={deleting}
          className="h-10 rounded-xl px-4"
        >
          <Trash2 className="size-4" aria-hidden="true" />
          {deleting ? 'جارٍ الحذف…' : 'احذف المشروع'}
        </Button>
      </section>
    </div>
  )
}
