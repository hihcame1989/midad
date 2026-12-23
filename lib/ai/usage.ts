import { and, eq, sql } from 'drizzle-orm'

import { db } from '@/lib/db'
import { aiUsage } from '@/lib/db/schema'

import { AI_LIMITS } from './config'

export type AiUsageSnapshot = {
  used: number
  limit: number
  remaining: number
}

function usageDay(date = new Date()) {
  return date.toISOString().slice(0, 10)
}

function snapshot(used: number): AiUsageSnapshot {
  const limit = AI_LIMITS.dailyRequests
  return { used, limit, remaining: Math.max(0, limit - used) }
}

export async function getAiUsage(userId: string): Promise<AiUsageSnapshot> {
  const [row] = await db
    .select({ count: aiUsage.count })
    .from(aiUsage)
    .where(and(eq(aiUsage.userId, userId), eq(aiUsage.day, usageDay())))
    .limit(1)

  return snapshot(row?.count ?? 0)
}

export type ClaimUsageResult = { ok: true; usage: AiUsageSnapshot } | { ok: false; usage: AiUsageSnapshot }

/**
 * Atomically reserves one request from today's allowance. The conditional upsert
 * makes concurrent requests unable to push the counter past the daily limit.
 */
export async function claimAiUsage(userId: string): Promise<ClaimUsageResult> {
  const day = usageDay()
  const rows = await db
    .insert(aiUsage)
    .values({ userId, day, count: 1 })
    .onConflictDoUpdate({
      target: [aiUsage.userId, aiUsage.day],
      set: { count: sql`${aiUsage.count} + 1`, updatedAt: new Date() },
      setWhere: sql`${aiUsage.count} < ${AI_LIMITS.dailyRequests}`,
    })
    .returning({ count: aiUsage.count })

  if (rows.length === 0) return { ok: false, usage: await getAiUsage(userId) }
  return { ok: true, usage: snapshot(rows[0].count) }
}

/** Gives the request back when the provider fails before producing anything useful. */
export async function releaseAiUsage(userId: string) {
  await db
    .update(aiUsage)
    .set({ count: sql`greatest(${aiUsage.count} - 1, 0)`, updatedAt: new Date() })
    .where(and(eq(aiUsage.userId, userId), eq(aiUsage.day, usageDay())))
}
