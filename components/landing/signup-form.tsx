'use client'

import { useId, useState } from 'react'
import { ArrowLeft, CircleCheck, LoaderCircle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type SignupFormProps = {
  ctaLabel: string
  variant?: 'paper' | 'band'
  className?: string
}

type Status = 'idle' | 'pending' | 'done' | 'error'

export function SignupForm({ ctaLabel, variant = 'paper', className }: SignupFormProps) {
  const inputId = useId()
  const errorId = `${inputId}-error`
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'pending') return

    setStatus('pending')
    setError(null)

    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean
        error?: string
      }

      if (!response.ok || !data.ok) {
        setError(data.error ?? 'ما قدرنا نسجّل بريدك، جرّب مرة ثانية.')
        setStatus('error')
        return
      }

      setStatus('done')
    } catch {
      setError('تعذّر الاتصال بالخادم. تحقّق من اتصالك وجرّب مرة ثانية.')
      setStatus('error')
    }
  }

  if (status === 'done') {
    return (
      <div
        role="status"
        className={cn(
          'flex items-start gap-3 rounded-2xl border px-4 py-4 text-sm leading-relaxed',
          variant === 'band'
            ? 'border-primary-foreground/20 bg-primary-foreground/10 text-primary-foreground'
            : 'border-border bg-card text-foreground',
          className,
        )}
      >
        <CircleCheck
          className={cn(
            'mt-0.5 size-5 shrink-0',
            variant === 'band' ? 'text-primary-foreground' : 'text-primary',
          )}
          aria-hidden="true"
        />
        <p>
          وصلنا بريدك{' '}
          <span className="font-medium break-all">{email}</span>. بنرسل لك رابط
          التفعيل أول ما ينفتح التسجيل.
        </p>
      </div>
    )
  }

  const isPending = status === 'pending'

  return (
    <div className={cn('w-full', className)}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor={inputId} className="sr-only">
          البريد الإلكتروني
        </label>
        <input
          id={inputId}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (status === 'error') {
              setStatus('idle')
              setError(null)
            }
          }}
          placeholder="بريدك الإلكتروني"
          aria-invalid={status === 'error'}
          aria-describedby={status === 'error' ? errorId : undefined}
          className={cn(
            'h-12 w-full min-w-0 flex-1 rounded-xl border bg-card px-4 text-base text-foreground',
            'placeholder:text-muted-foreground/70',
            'outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40',
            'aria-invalid:border-accent aria-invalid:ring-3 aria-invalid:ring-accent/20',
          )}
        />
        <Button
          type="submit"
          disabled={isPending}
          className={cn(
            'h-12 shrink-0 rounded-xl px-6 text-base font-medium',
            variant === 'band' &&
              'bg-background text-foreground hover:bg-background/90 focus-visible:border-background focus-visible:ring-background/40',
          )}
        >
          {isPending ? (
            <>
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              جاري الإرسال…
            </>
          ) : (
            <>
              {ctaLabel}
              <ArrowLeft data-icon="inline-end" className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </form>

      <p
        id={errorId}
        role="alert"
        className={cn(
          'mt-2 text-sm',
          variant === 'band' ? 'text-primary-foreground' : 'text-accent',
          status === 'error' ? 'block' : 'sr-only',
        )}
      >
        {error}
      </p>
    </div>
  )
}
