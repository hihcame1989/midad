import { NextResponse } from 'next/server'
import { and, eq, isNull, lt, or, sql } from 'drizzle-orm'

import { db } from '@/lib/db'
import { waitlist } from '@/lib/db/schema'
import { sendWaitlistConfirmation } from '@/lib/email'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const RESEND_COOLDOWN = sql`now() - interval '10 minutes'`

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

  try {
    await db.insert(waitlist).values({ email }).onConflictDoNothing({ target: waitlist.email })

    // Claim the send atomically so two requests for the same address cannot both email.
    const claimed = await db
      .update(waitlist)
      .set({ confirmationSentAt: sql`now()` })
      .where(
        and(
          eq(waitlist.email, email),
          or(isNull(waitlist.confirmationSentAt), lt(waitlist.confirmationSentAt, RESEND_COOLDOWN)),
        ),
      )
      .returning({ id: waitlist.id })

    if (claimed.length === 0) {
      return NextResponse.json({ ok: true })
    }

    const sent = await sendWaitlistConfirmation(email)

    if (!sent) {
      await db.update(waitlist).set({ confirmationSentAt: null }).where(eq(waitlist.email, email))
      return NextResponse.json(
        { ok: false, error: 'سجّلنا بريدك، لكن ما قدرنا نرسل رسالة التأكيد الحين. جرّب مرة ثانية بعد قليل.' },
        { status: 502 },
      )
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[v0] Waitlist signup failed:', error)
    return NextResponse.json(
      { ok: false, error: 'ما قدرنا نسجّل بريدك الحين، جرّب مرة ثانية.' },
      { status: 500 },
    )
  }
}
