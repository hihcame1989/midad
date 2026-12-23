'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Save, Trash2 } from 'lucide-react'

import { deleteProject, updateProject } from '@/app/dashboard/actions'
import { Button } from '@/components/ui/button'
import { fieldClassName, labelClassName } from '@/components/ui/form-styles'
import {
  countWords,
  initialProjectFormState,
  PROJECT_KINDS,
  PROJECT_LIMITS,
} from '@/lib/projects'

type WorkspaceProject = {
  id: string
  title: string
  kind: string
  description: string
  content: string
  updatedAtLabel: string
}

function savedTimeLabel(iso: string) {
  return new Intl.DateTimeFormat('ar', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}

export function ProjectWorkspace({ project }: { project: WorkspaceProject }) {
  const [state, formAction, pending] = useActionState(updateProject, initialProjectFormState)
  const formRef = useRef<HTMLFormElement>(null)
  const [content, setContent] = useState(project.content)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        formRef.current?.requestSubmit()
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  async function handleDelete() {
    const confirmed = window.confirm('نحذف المشروع نهائياً؟ ما في رجعة بعد الحذف.')
    if (!confirmed) return
    setDeleting(true)
    try {
      await deleteProject(project.id)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/dashboard"
        className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ArrowRight className="size-4" aria-hidden="true" />
        كل المشاريع
      </Link>

      <form ref={formRef} action={formAction} className="flex flex-col gap-6">
        <input type="hidden" name="projectId" value={project.id} />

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
              defaultValue={project.title}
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
                  defaultValue={project.kind}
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
                  defaultValue={project.description}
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
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                {countWords(content).toLocaleString('ar')} كلمة
              </span>
            </div>
            <textarea
              id="project-content"
              name="content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={PROJECT_LIMITS.content}
              placeholder="اكتب هنا… خذ نفساً طويلاً، والباقي علينا."
              className={`${fieldClassName} min-h-[26rem] resize-y p-5 text-base leading-loose`}
            />
          </div>

          {state.status === 'error' && state.message ? (
            <p
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed text-destructive"
            >
              {state.message}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <div aria-live="polite" className="text-sm">
              {pending ? (
                <span className="text-muted-foreground">جارٍ الحفظ…</span>
              ) : state.status === 'saved' && state.savedAt ? (
                <span className="font-medium text-primary">
                  تم الحفظ {savedTimeLabel(state.savedAt)}
                </span>
              ) : (
                <span className="text-muted-foreground">
                  الحفظ يدوي. اختصار Ctrl + S يحفظ بسرعة.
                </span>
              )}
            </div>
            <Button
              type="submit"
              size="lg"
              disabled={pending}
              className="h-11 rounded-xl px-5 text-sm font-semibold"
            >
              <Save className="size-4" aria-hidden="true" />
              حفظ التعديلات
            </Button>
          </div>
        </div>
      </form>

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
