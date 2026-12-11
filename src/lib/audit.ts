import { headers } from "next/headers";
import type { AuthUser } from "./auth";
import { env } from "cloudflare:workers";

/**
 * Writes an audit record for an administrative action. Failures are logged
 * but never break the underlying operation.
 */
export async function auditLog(
  user: AuthUser | null,
  action: string,
  entity: string,
  entityId: string | null,
  details: Record<string, unknown> = {},
): Promise<void> {
  try {
    const ip =
      (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ??
      (await headers()).get("x-real-ip") ??
      null;
    await env.DB.prepare(`
      INSERT INTO audit_logs
        (id, user_id, user_email, action, entity, entity_id, details, ip_address, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      crypto.randomUUID(),
      user?.id ?? null,
      user?.email ?? null,
      action,
      entity,
      entityId,
      JSON.stringify(details),
      ip,
      Date.now(),
    ).run();
  } catch (err) {
    console.error("Failed to write audit log", err);
  }
}
