import { NextResponse } from 'next/server'

import { getApiUser, unauthorizedResponse } from '@/lib/ai/guard'
import { getAiUsage } from '@/lib/ai/usage'

export async function GET() {
  const user = await getApiUser()
  if (!user) return unauthorizedResponse()

  const usage = await getAiUsage(user.id)
  return NextResponse.json({ ok: true, usage })
}
