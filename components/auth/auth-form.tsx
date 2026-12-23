'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, KeyRound, ShieldCheck } from 'lucide-react'

import { requestLoginCode } from '@/app/auth/actions'
import { Button } from '@/components/ui/button'
import { fieldClassName, labelClassName } from '@/components/ui/form-styles'
import { authClient } from '@/lib/auth-client'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RESEND_SECONDS = 60

type AuthError = { code?: string; message?: string; status?: number }
type Step = 'email' | 'code'

function verifyErrorMessage(error: AuthError) {
  if (error.code === 'OTP_EXPIRED') return 'انتهت صلاحية الرمز. اطلب رمزاً جديداً.'
  if (error.code === 'TOO_MANY_ATTEMPTS')
    return 'تجاوزت عدد المحاولات المسموح. اطلب رمزاً جديداً.'
  if (error.code === 'INVALID_OTP')
    return 'الرمز غير صحيح. تأكد من الأرقام وجرّب مرة ثانية.'
  if (error.status === 429) return 'محاولات كثيرة خلال وقت قصير. انتظر لحظة ثم أعد المحاولة.'
  return 'تعذّر التحقق من الرمز. جرّب مرة ثانية.'
}

export function AuthForm() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'sending' | 'verifying' | null>(null)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  async function requestCode(target: string) {
    const clean = target.trim().toLowerCase()
    if (!EMAIL_PATTERN.test(clean)) {
      setError('اكتب بريداً إلكترونياً صحيحاً، مثل name@example.com.')
      return
    }

    setBusy('sending')
    setError(null)
    try {
      const result = await requestLoginCode(clean)
      if (!result.ok) {
        if (result.reason === 'cooldown') {
          const retryAfter = result.retryAfter ?? RESEND_SECONDS
          setCooldown(retryAfter)
          setError(`أرسلنا رمزاً قبل قليل. تقدر تطلب واحداً جديداً بعد ${retryAfter} ثانية.`)
        } else if (result.reason === 'invalid_email') {
          setError('اكتب بريداً إلكترونياً صحيحاً، مثل name@example.com.')
        } else {
          setError('تعذّر إرسال الرمز الآن. تأكد من البريد الإلكتروني وأعد المحاولة بعد قليل.')
        }
        return
      }
      setEmail(clean)
      setOtp('')
      setStep('code')
      setCooldown(RESEND_SECONDS)
    } catch {
      setError('ما قدرنا نوصل للخدمة. تحقق من اتصالك وجرّب مرة ثانية.')
    } finally {
      setBusy(null)
    }
  }

  function handleRequestEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void requestCode(email.trim().toLowerCase())
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (otp.length !== 6) {
      setError('الرمز مكوّن من ٦ أرقام.')
      return
    }

    setBusy('verifying')
    setError(null)
    try {
      const { error: verifyError } = await authClient.signIn.emailOtp({
        email,
        otp,
        name: email.split('@')[0],
      })
      if (verifyError) {
        setError(verifyErrorMessage(verifyError))
        return
      }
      router.replace('/dashboard')
      router.refresh()
    } catch {
      setError('ما قدرنا نتحقق من الرمز الآن. جرّب مرة ثانية.')
    } finally {
      setBusy(null)
    }
  }

  function restart() {
    setStep('email')
    setOtp('')
    setError(null)
    setCooldown(0)
  }

  return (
    <div className="flex flex-col gap-7">
      <div>
        <p className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground">
          <span className="inline-block size-1.5 rounded-full bg-accent" aria-hidden="true" />
          {step === 'email' ? 'الدخول إلى مِداد' : 'الخطوة الثانية'}
        </p>
        <h1
          id="auth-title"
          className="mt-4 font-heading text-3xl leading-snug font-bold text-balance sm:text-4xl"
        >
          {step === 'email' ? 'ادخل إلى مساحة عملك' : 'وصلك رمز على بريدك'}
        </h1>
        <p className="mt-3 leading-relaxed text-muted-foreground text-pretty">
          {step === 'email' ? (
            'بريدك يكفي. نرسل لك رمزاً مؤقتاً من ٦ أرقام، وإن كان بريدك جديداً ننشئ حسابك مباشرة.'
          ) : (
            <>
              أرسلنا الرمز إلى{' '}
              <span className="font-medium break-all text-foreground" dir="ltr">
                {email}
              </span>
              . اكتبه هنا خلال ١٠ دقائق.
            </>
          )}
        </p>
      </div>

      {step === 'email' ? (
        <form onSubmit={handleRequestEmail} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-email" className={labelClassName}>
              البريد الإلكتروني
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              dir="ltr"
              placeholder="name@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'auth-error' : undefined}
              className={`${fieldClassName} h-12 text-left text-base`}
            />
          </div>

          {error ? (
            <p
              id="auth-error"
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed text-destructive"
            >
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            size="lg"
            disabled={busy === 'sending'}
            className="h-12 rounded-xl text-base font-semibold"
          >
            <KeyRound className="size-4" aria-hidden="true" />
            {busy === 'sending' ? 'جارٍ إرسال الرمز…' : 'أرسل لي رمز الدخول'}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-otp" className={labelClassName}>
              رمز التحقق
            </label>
            <input
              id="auth-otp"
              name="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              dir="ltr"
              maxLength={6}
              autoFocus
              placeholder="000000"
              value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'auth-error' : undefined}
              className={`${fieldClassName} h-16 text-center font-mono text-2xl tracking-[0.45em] placeholder:text-muted-foreground/30`}
            />
          </div>

          {error ? (
            <p
              id="auth-error"
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed text-destructive"
            >
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            size="lg"
            disabled={busy === 'verifying'}
            className="h-12 rounded-xl text-base font-semibold"
          >
            {busy === 'verifying' ? 'جارٍ التحقق…' : 'تأكيد الرمز والدخول'}
          </Button>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
            <button
              type="button"
              onClick={restart}
              className="inline-flex items-center gap-1.5 rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
              تغيير البريد الإلكتروني
            </button>
            <button
              type="button"
              disabled={cooldown > 0 || busy === 'sending'}
              onClick={() => void requestCode(email)}
              className="rounded-md font-medium text-primary underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:text-muted-foreground disabled:no-underline"
            >
              {busy === 'sending'
                ? 'جارٍ الإرسال…'
                : cooldown > 0
                  ? `إعادة الإرسال بعد ${cooldown} ثانية`
                  : 'إعادة إرسال الرمز'}
            </button>
          </div>
        </form>
      )}

      <p className="flex items-start gap-2 border-t border-border pt-5 text-sm leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        بدون كلمات مرور: رمز مؤقت لكل دخول، وتخرج من حسابك بضغطة واحدة من لوحتك.
      </p>
    </div>
  )
}
