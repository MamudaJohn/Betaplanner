import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

const requiredTables = [
  "articles",
  "audit_logs",
  "enquiries",
  "form_rate_limits",
  "packages",
  "password_reset_tokens",
  "properties",
  "property_images",
  "sessions",
  "settings",
  "users",
];

export async function GET() {
  try {
    const { results } = await env.DB.prepare(`
      SELECT name
      FROM sqlite_schema
      WHERE type = 'table'
    `).all<{ name: string }>();

    const existing = new Set(
      results.map((row) => row.name),
    );

    const ready = requiredTables.every(
      (table) => existing.has(table),
    );

    return Response.json(
      { ready },
      { status: ready ? 200 : 503 },
    );
  } catch {
    return Response.json(
      { ready: false },
      { status: 503 },
    );
  }
}