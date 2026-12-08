import { headers } from "next/headers";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import type { AuthUser } from "./auth";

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
    await db.insert(auditLogs).values({
      userId: user?.id ?? null,
      userEmail: user?.email ?? null,
      action,
      entity,
      entityId,
      details,
      ipAddress: ip,
    });
  } catch (err) {
    console.error("Failed to write audit log", err);
  }
}
