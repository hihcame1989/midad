'use client'

import { useActionState } from 'react'
import { Plus } from 'lucide-react'

import { createProject } from '@/app/dashboard/actions'
import { Button } from '@/components/ui/button'
import { fieldClassName, labelClassName } from '@/components/ui/form-styles'
import { initialProjectFormState, PROJECT_KINDS, PROJECT_LIMITS } from '@/lib/projects'

export function CreateProjectForm() {
  const [state, formAction, pending] = useActionState(createProject, initialProjectFormState)

  return (
    <section
      aria-labelledby="new-project-title"
      className="rounded-3xl border border-border bg-card p-6 shadow-[0_30px_70px_-45px_var(--card-shadow)]"
    >
      <form action={formAction} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h2 id="new-project-title" className="font-heading text-xl font-bold">
            مشروع جديد
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            اختر عنواناً ونوعاً، وننقلك مباشرة إلى محرّر المشروع.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="new-title" className={labelClassName}>
            عنوان المشروع
          </label>
          <input
            id="new-title"
            name="title"
            required
            maxLength={PROJECT_LIMITS.title}
            placeholder="مثال: افتتاحية العدد الجديد"
            className={fieldClassName}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="new-kind" className={labelClassName}>
            نوع النص
          </label>
          <select id="new-kind" name="kind" defaultValue="article" className={fieldClassName}>
            {PROJECT_KINDS.map((kind) => (
              <option key={kind.value} value={kind.value}>
                {kind.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="new-description" className={labelClassName}>
            وصف قصير{' '}
            <span className="font-normal text-muted-foreground">(اختياري)</span>
          </label>
          <textarea
            id="new-description"
            name="description"
            rows={2}
            maxLength={PROJECT_LIMITS.description}
            placeholder="لمن هذا النص؟ وما فكرته الرئيسية؟"
            className={`${fieldClassName} resize-none`}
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

        <Button
          type="submit"
          size="lg"
          disabled={pending}
          className="h-11 rounded-xl text-sm font-semibold"
        >
          <Plus className="size-4" aria-hidden="true" />
          {pending ? 'جارٍ إنشاء المشروع…' : 'أنشئ المشروع'}
        </Button>
      </form>
    </section>
  )
}
