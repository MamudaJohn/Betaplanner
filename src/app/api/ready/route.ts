import { sql } from "drizzle-orm";
import { db } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await db.execute<{ ready: boolean }>(sql`
      SELECT bool_and(to_regclass(name) IS NOT NULL) AS ready
        FROM unnest(ARRAY[
        'articles', 'audit_logs', 'enquiries', 'form_rate_limits',
        'packages', 'password_reset_tokens', 'properties',
        'property_images', 'sessions', 'settings', 'users'
      ]) AS required(name)
    `);

    const ready = result.rows[0]?.ready === true;
    return Response.json({ ready }, { status: ready ? 200 : 503 });
  } catch {
    return Response.json({ ready: false }, { status: 503 });
  }
}