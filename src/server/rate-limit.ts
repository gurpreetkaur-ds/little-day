import { sql } from "drizzle-orm";
import type { Database } from "@/db";
import { apiRateLimit } from "@/db/schema";

/**
 * Fixed-window rate limiter stored in Postgres, so limits hold across serverless instances.
 * A single upsert both resets expired windows and increments — no read-modify-write race.
 */
export async function hitRateLimit(
  db: Database,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; remaining: number }> {
  const now = new Date();
  const windowStart = new Date(Math.floor(now.getTime() / (windowSeconds * 1000)) * windowSeconds * 1000);
  const [row] = await db
    .insert(apiRateLimit)
    .values({ key, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: apiRateLimit.key,
      set: {
        count: sql`case when ${apiRateLimit.windowStart} = ${windowStart.toISOString()}::timestamptz then ${apiRateLimit.count} + 1 else 1 end`,
        windowStart,
      },
    })
    .returning({ count: apiRateLimit.count });
  return { allowed: row.count <= limit, remaining: Math.max(0, limit - row.count) };
}
