import { createHash } from "node:crypto";
import { env } from "cloudflare:workers";

export async function rateLimit(
  key: string,
  max = 5,
  windowMs = 600_000,
): Promise<boolean> {
  const bucket = createHash("sha256")
    .update(key)
    .digest("hex");

  const now = Date.now();
  const expiresAt = now + windowMs;

  // Occasionally remove expired entries.
  if (Math.random() < 0.01) {
    await env.DB.prepare(`
      DELETE FROM form_rate_limits
      WHERE expires_at <= ?
    `)
      .bind(now)
      .run();
  }

  const result = await env.DB.prepare(`
    INSERT INTO form_rate_limits (
      key,
      hits,
      expires_at
    )
    VALUES (?1, 1, ?2)

    ON CONFLICT(key) DO UPDATE SET
      hits = CASE
        WHEN expires_at <= ?3 THEN 1
        ELSE hits + 1
      END,

      expires_at = CASE
        WHEN expires_at <= ?3 THEN excluded.expires_at
        ELSE expires_at
      END

    WHERE expires_at <= ?3 OR hits < ?4

    RETURNING hits
  `)
    .bind(bucket, expiresAt, now, max)
    .first<{ hits: number }>();

  return result !== null;
}