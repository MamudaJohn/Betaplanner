import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { formRateLimits } from "@/db/schema";

export async function rateLimit(
  key: string,
  max = 5,
  windowMs = 600_000,
): Promise<boolean> {
  const bucket = createHash("sha256").update(key).digest("hex");
  const { hits, expiresAt } = formRateLimits;
  const expired = sql`${expiresAt} <= statement_timestamp()`;
  const nextExpiry = sql`
    statement_timestamp() + ${windowMs}::integer * interval '1 millisecond'
  `;

  // Occasionally remove expired entries for visitors who never return.
  if (Math.random() < 0.01) {
    await db.delete(formRateLimits).where(expired);
  }

  const rows = await db
    .insert(formRateLimits)
    .values({ key: bucket, hits: 1, expiresAt: nextExpiry })
    .onConflictDoUpdate({
      target: formRateLimits.key,
      set: {
        hits: sql`case when ${expired} then 1 else ${hits} + 1 end`,
        expiresAt: sql`case when ${expired} then ${nextExpiry} else ${expiresAt} end`,
      },
      setWhere: sql`${expired} or ${hits} < ${max}`,
    })
    .returning({ hits });

  return rows.length === 1;
}