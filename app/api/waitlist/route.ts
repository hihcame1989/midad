import { NextResponse } from 'next/server'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Signups are validated only; connect a database or email provider here to persist them.
export async function POST(request: Request) {
  let payload: unknown

  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'طلب غير صالح.' }, { status: 400 })
  }

  const rawEmail = (payload as { email?: unknown } | null)?.email
  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : ''

  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { ok: false, error: 'اكتب بريداً إلكترونياً صحيحاً.' },
      { status: 400 },
    )
  }

  return NextResponse.json({ ok: true })
}
