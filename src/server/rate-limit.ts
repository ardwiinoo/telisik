import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";

export type Limit = { max: number; windowSeconds: number };
export type LimitResult = { allowed: boolean; retryAfterSeconds: number };

/**
 * Counts one request. A single statement both counts and starts new windows, so
 * concurrent requests cannot slip past the limit.
 */
export async function consumeRateLimit(
  ipHash: string,
  tool: string,
  limit: Limit,
): Promise<LimitResult> {
  const newReset = sql`now() + ${limit.windowSeconds} * interval '1 second'`;
  const [row] = await db()
    .insert(rateLimits)
    .values({ ipHash, tool, count: 1, resetAt: newReset })
    .onConflictDoUpdate({
      target: [rateLimits.ipHash, rateLimits.tool],
      set: {
        count: sql`case when ${rateLimits.resetAt} <= now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} <= now() then ${newReset} else ${rateLimits.resetAt} end`,
      },
    })
    .returning({
      count: rateLimits.count,
      // Requests that waited for each other can see a start time slightly later than their own.
      retryAfterSeconds: sql<number>`least(${limit.windowSeconds}, greatest(1, ceil(extract(epoch from ${rateLimits.resetAt} - now()))))::int`,
    });
  return { allowed: row.count <= limit.max, retryAfterSeconds: row.retryAfterSeconds };
}

export async function deleteExpiredRateLimits() {
  await db().delete(rateLimits).where(lt(rateLimits.resetAt, sql`now()`));
}
