const RESEND_API_URL = 'https://api.resend.com/emails'
const TEST_SENDER = 'onboarding@resend.dev'

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

type EmailContent = {
  subject: string
  html: string
  text: string
}

type ResendOutcome = { ok: true } | { ok: false; status: number; message: string }

function brandFrame(body: string, footnote: string) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
  <body style="margin:0;padding:0;background-color:#faf8f3;font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#1a2639;">
    <div style="max-width:560px;margin:0 auto;padding:32px 20px;">
      <div style="font-size:22px;font-weight:700;color:#1f4468;letter-spacing:-0.01em;">مِداد</div>
      <div style="height:2px;width:36px;background-color:#b4442c;border-radius:2px;margin:10px 0 24px;"></div>

      <div style="background-color:#ffffff;border:1px solid #e7e1d4;border-radius:16px;padding:28px 24px;">
        ${body}
      </div>

      <p style="margin:20px 4px 0;font-size:12px;line-height:1.8;color:#7b8494;">
        ${footnote}
      </p>
    </div>
  </body>
</html>`
}

function waitlistHtml(email: string) {
  const safeEmail = escapeHtml(email)
  return brandFrame(
    `<h1 style="margin:0 0 12px;font-size:22px;line-height:1.4;font-weight:700;color:#1a2639;">
          وصلنا بريدك، وبنجهّز لك التجربة.
        </h1>
        <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#4b5668;">
          سجّلنا <span style="font-weight:600;color:#1a2639;direction:ltr;display:inline-block;">${safeEmail}</span> في قائمة الانتظار.
          أول ما يفتح التسجيل بنرسل لك رابط التفعيل، وتقدر تجرّب مِداد <strong style="color:#1a2639;">١٤ يوماً مجاناً</strong>.
        </p>

        <div style="border-top:1px solid #eee8db;padding-top:16px;font-size:14px;line-height:1.9;color:#4b5668;">
          <div>• تدقيق فوري للأخطاء الإملائية والنحوية</div>
          <div>• إعادة صياغة أوضح تحافظ على أسلوبك</div>
          <div>• قوالب عربية جاهزة للرسائل والتقارير</div>
        </div>`,
    'وصلك هذا البريد لأنك سجّلت بريدك في صفحة مِداد. إذا ما كنت أنت صاحب التسجيل، تجاهل هذه الرسالة.',
  )
}

function waitlistText(email: string) {
  return [
    'وصلنا بريدك، وبنجهّز لك التجربة.',
    '',
    `سجّلنا ${email} في قائمة الانتظار. أول ما يفتح التسجيل بنرسل لك رابط التفعيل، وتقدر تجرّب مِداد ١٤ يوماً مجاناً.`,
    '',
    '- تدقيق فوري للأخطاء الإملائية والنحوية',
    '- إعادة صياغة أوضح تحافظ على أسلوبك',
    '- قوالب عربية جاهزة للرسائل والتقارير',
    '',
    'إذا ما كنت أنت صاحب التسجيل، تجاهل هذه الرسالة.',
  ].join('\n')
}

type OtpPurpose = 'sign-in' | 'email-verification' | 'forget-password' | 'change-email'

const OTP_COPY: Record<OtpPurpose, { subject: string; heading: string; lead: string }> = {
  'sign-in': {
    subject: 'رمز الدخول إلى مِداد',
    heading: 'رمز الدخول إلى حسابك',
    lead: 'أدخل الرمز التالي في صفحة الدخول لتكمل إلى مساحة عملك.',
  },
  'email-verification': {
    subject: 'تحقّق من بريدك — مِداد',
    heading: 'تحقّق من بريدك الإلكتروني',
    lead: 'أدخل الرمز التالي لتأكيد بريدك الإلكتروني.',
  },
  'forget-password': {
    subject: 'رمز استعادة كلمة المرور — مِداد',
    heading: 'استعادة كلمة المرور',
    lead: 'أدخل الرمز التالي لإعادة تعيين كلمة المرور.',
  },
  'change-email': {
    subject: 'رمز تغيير البريد الإلكتروني — مِداد',
    heading: 'تغيير بريدك الإلكتروني',
    lead: 'أدخل الرمز التالي لتأكيد بريدك الجديد.',
  },
}

function otpHtml(otp: string, purpose: OtpPurpose) {
  const copy = OTP_COPY[purpose]
  return brandFrame(
    `<h1 style="margin:0 0 10px;font-size:22px;line-height:1.4;font-weight:700;color:#1a2639;">
          ${copy.heading}
        </h1>
        <p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#4b5668;">
          ${copy.lead}
        </p>

        <div style="margin:22px 0 18px;text-align:center;">
          <div style="display:inline-block;direction:ltr;background-color:#faf8f3;border:1px solid #e7e1d4;border-radius:12px;padding:14px 26px;font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:700;letter-spacing:0.28em;color:#1f4468;">${escapeHtml(otp)}</div>
        </div>

        <p style="margin:0;font-size:14px;line-height:1.8;color:#4b5668;">
          الرمز صالح لمدة <strong style="color:#1a2639;">١٠ دقائق</strong> ولمرة واحدة. لا تشاركه مع أحد.
        </p>`,
    'إذا ما طلبت هذا الرمز فتجاهل هذه الرسالة، وحسابك يبقى آمناً.',
  )
}

function otpText(otp: string, purpose: OtpPurpose) {
  const copy = OTP_COPY[purpose]
  return [
    `${copy.heading}`,
    '',
    `${copy.lead}`,
    '',
    otp,
    '',
    'الرمز صالح لمدة ١٠ دقائق ولمرة واحدة. لا تشاركه مع أحد.',
    '',
    'إذا ما طلبت هذا الرمز فتجاهل هذه الرسالة.',
  ].join('\n')
}

async function sendWith(from: string, to: string, content: EmailContent): Promise<ResendOutcome> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return { ok: false, status: 0, message: 'RESEND_API_KEY is missing' }

  try {
    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: content.subject,
        html: content.html,
        text: content.text,
      }),
    })

    if (response.ok) return { ok: true }

    const body = await response.text()
    return { ok: false, status: response.status, message: body }
  } catch (error) {
    return {
      ok: false,
      status: 0,
      message: error instanceof Error ? error.message : 'Unknown Resend error',
    }
  }
}

/**
 * Sends a message through Resend. Once the domain in RESEND_EMAIL_DOMAIN is
 * verified it is used as the sender; until then we fall back to Resend's test
 * sender, which only delivers to the account owner.
 */
async function deliver(to: string, content: EmailContent) {
  const domain = process.env.RESEND_EMAIL_DOMAIN
  const senders = domain
    ? [`مِداد <hello@${domain}>`, `مِداد <${TEST_SENDER}>`]
    : [`مِداد <${TEST_SENDER}>`]

  for (const [index, from] of senders.entries()) {
    const outcome = await sendWith(from, to, content)
    if (outcome.ok) return true

    const nextSenderExists = index < senders.length - 1
    if (!nextSenderExists || !/not verified|domain/i.test(outcome.message)) break

    console.log('[v0] Resend rejected the domain sender, retrying with test sender:', outcome.message)
  }

  console.error('[v0] Resend delivery failed for', to)
  return false
}

export async function sendWaitlistConfirmation(email: string) {
  return deliver(email, {
    subject: 'وصلنا بريدك — مِداد',
    html: waitlistHtml(email),
    text: waitlistText(email),
  })
}

export async function sendOtpEmail(email: string, otp: string, purpose: OtpPurpose) {
  return deliver(email, {
    subject: `${OTP_COPY[purpose].subject}: ${otp}`,
    html: otpHtml(otp, purpose),
    text: otpText(otp, purpose),
  })
}
