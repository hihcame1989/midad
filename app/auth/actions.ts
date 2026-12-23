'use server'

import { eq } from 'drizzle-orm'

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { verification } from '@/lib/db/schema'
import { sendOtpEmail } from '@/lib/email'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const REQUEST_COOLDOWN_SECONDS = 60

export type RequestCodeResult =
  | { ok: true }
  | { ok: false; reason: 'invalid_email' | 'cooldown' | 'send_failed'; retryAfter?: number }

/**
 * Issues a sign-in OTP through Better Auth's verification store, then sends it
 * ourselves so a failed delivery reaches the user instead of failing silently.
 */
export async function requestLoginCode(rawEmail: string): Promise<RequestCodeResult> {
  const email = rawEmail.trim().toLowerCase()
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return { ok: false, reason: 'invalid_email' }
  }

  const identifier = `sign-in-otp-${email}`
  const [existing] = await db
    .select({ createdAt: verification.createdAt })
    .from(verification)
    .where(eq(verification.identifier, identifier))
    .limit(1)

  if (existing) {
    const elapsedSeconds = (Date.now() - existing.createdAt.getTime()) / 1000
    if (elapsedSeconds < REQUEST_COOLDOWN_SECONDS) {
      return {
        ok: false,
        reason: 'cooldown',
        retryAfter: Math.ceil(REQUEST_COOLDOWN_SECONDS - elapsedSeconds),
      }
    }
  }

  const otp = await auth.api.createVerificationOTP({ body: { email, type: 'sign-in' } })
  const sent = await sendOtpEmail(email, otp, 'sign-in')

  if (!sent) {
    await db.delete(verification).where(eq(verification.identifier, identifier))
    return { ok: false, reason: 'send_failed' }
  }

  return { ok: true }
}
