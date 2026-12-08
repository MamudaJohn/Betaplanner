import fs from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";

const ALLOWED_FOLDERS = new Set(["properties", "articles"]);
const SAFE_NAME = /^[A-Za-z0-9._-]+$/;
const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

/**
 * Serves uploaded images from the server-side `uploads/` directory.
 * Only known sub-folders and strictly validated file names are allowed,
 * which prevents path traversal. Property and article images are public
 * marketing assets; nothing private is stored here.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await params;
  if (segments.length !== 2) {
    return new Response("Not found", { status: 404 });
  }
  const [folder, name] = segments;
  if (!ALLOWED_FOLDERS.has(folder) || !SAFE_NAME.test(name) || name.includes("..")) {
    return new Response("Not found", { status: 404 });
  }
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const contentType = CONTENT_TYPES[ext];
  if (!contentType) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const data = await fs.readFile(path.join(process.cwd(), "uploads", folder, name));
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
