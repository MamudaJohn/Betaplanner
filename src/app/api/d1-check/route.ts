import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

const expectedTables = [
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
  const { results } = await env.DB
    .prepare("SELECT name FROM sqlite_schema WHERE type = 'table'")
    .all<{ name: string }>();

  const actual = new Set(results.map((row) => row.name));
  const missing = expectedTables.filter((name) => !actual.has(name));

  return Response.json(
    {
      ready: missing.length === 0,
      tablesFound: expectedTables.length - missing.length,
      missing,
    },
    { status: missing.length === 0 ? 200 : 503 },
  );
}