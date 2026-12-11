import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await env.DB
      .prepare("SELECT 1 AS ok")
      .first<{ ok: number }>();

    const ok = result?.ok === 1;

    return Response.json(
      { ok },
      { status: ok ? 200 : 503 },
    );
  } catch {
    return Response.json(
      { ok: false },
      { status: 503 },
    );
  }
}