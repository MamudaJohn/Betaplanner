import { env } from "cloudflare:workers";
import { getAuthUser } from "@/lib/auth";
import { getImage, isValidMediaName } from "@/lib/storage";
import { permissionsFor } from "@/lib/access";
import { adminIdentity } from "@/admin-gate";

export const dynamic = "force-dynamic";

function notFound() {
  return new Response("Not found", {
    status: 404,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await params;

  if (segments.length !== 2) return notFound();

  const [folder, name] = segments;

  if (folder !== "properties" && folder !== "articles") {
    return notFound();
  }

  if (!isValidMediaName(name)) return notFound();

  const url = `/api/uploads/${folder}/${name}`;

  try {
    const record =
      folder === "properties"
        ? await env.DB.prepare(
            `SELECT MAX(
               CASE WHEN p.availability IN ('published', 'let')
               THEN 1 ELSE 0 END
             ) AS visible
             FROM property_images i
             INNER JOIN properties p ON p.id = i.property_id
             WHERE i.url = ?
             HAVING COUNT(*) > 0`,
          )
            .bind(url)
            .first<{ visible: number }>()
        : await env.DB.prepare(
            `SELECT MAX(
               CASE WHEN status = 'published'
               THEN 1 ELSE 0 END
             ) AS visible
             FROM articles
             WHERE featured_image = ?
             HAVING COUNT(*) > 0`,
          )
            .bind(url)
            .first<{ visible: number }>();

    if (!record) return notFound();

    const isPublic = record.visible === 1;

    if (!isPublic) {
      const identity = await adminIdentity();

      if (!identity) {
        return notFound();
      }

      const user = await getAuthUser();

      if (!user) {
        return notFound();
      }

      if (
        identity.email &&
        identity.email !==
          user.email.trim().toLowerCase()
      ) {
        return notFound();
      }

      const { valid, can } = await permissionsFor(user);

      if (!valid) {
        return notFound();
      }

      const allowed =
        folder === "properties"
          ? can("properties.read")
          : can("articles.read");

      if (!allowed) {
        return notFound();
      }
    }

    const object = await getImage(folder, name);

    if (!object) return notFound();

    return new Response(object.body, {
      headers: {
        "Content-Type":
          object.httpMetadata?.contentType ??
          "application/octet-stream",

        "Content-Length": String(object.size),

        "X-Content-Type-Options": "nosniff",

        "Cache-Control": isPublic
          ? "public, no-cache, must-revalidate"
          : "private, no-store",

        ETag: object.httpEtag,
      },
    });
  } catch (error) {
    console.error("[media] Image retrieval failed", error);

    return new Response("Image temporarily unavailable", {
      status: 503,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  }
}