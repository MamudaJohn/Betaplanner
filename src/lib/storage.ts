import { env } from "cloudflare:workers";
import { sniffImageExtension } from "@/lib/utils";
import { references } from "@/lib/media";

export type MediaFolder = "properties" | "articles";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const CONTENT_TYPES = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
} as const;

const SAFE_NAME =
  /^[a-zA-Z0-9_-]+\.(jpg|png|webp|gif|avif)$/;

export function isValidMediaName(name: string): boolean {
  return SAFE_NAME.test(name) && name.length <= 150;
}

function validateUploadedImage(
    buffer: Buffer,
  ): "jpg" | "png" | "webp" {
    if (buffer.length < 12 || buffer.length > MAX_IMAGE_BYTES) {
      throw new Error("Invalid image size.");
    }

    const ext = sniffImageExtension(buffer);

    if (ext === "jpg") {
      if (
        buffer[0] !== 0xff ||
        buffer[1] !== 0xd8 ||
        buffer[2] !== 0xff
      ) {
        throw new Error("Invalid JPEG image.");
      }

      return "jpg";
    }

    if (ext === "png") {
      const signature = Buffer.from([
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a,
      ]);

      if (!buffer.subarray(0, 8).equals(signature)) {
        throw new Error("Invalid PNG image.");
      }

      return "png";
    }

    if (ext === "webp") {
      if (
        buffer.length < 20 ||
        buffer.toString("ascii", 0, 4) !== "RIFF" ||
        buffer.toString("ascii", 8, 12) !== "WEBP" ||
        !["VP8 ", "VP8L", "VP8X"].includes(
          buffer.toString("ascii", 12, 16),
        )
      ) {
        throw new Error("Invalid WebP image.");
      }

      return "webp";
    }

    throw new Error(
      "Only JPEG, PNG and WebP images are supported.",
    );
  }

export async function uploadImage(
  folder: MediaFolder,
  buffer: Buffer,
): Promise<string> {
   const ext = validateUploadedImage(buffer);

  const name = `${crypto.randomUUID()}.${ext}`;
  const key = `${folder}/${name}`;

  const result = await env.MEDIA.put(
    key,
    new Uint8Array(buffer),
    {
      httpMetadata: {
        contentType: CONTENT_TYPES[ext],
      },
    },
  );

  if (!result) {
    throw new Error("Image upload failed.");
  }

  return `/api/uploads/${key}`;
}

export async function getImage(
  folder: MediaFolder,
  name: string,
) {
  if (!isValidMediaName(name)) return null;

  return env.MEDIA.get(`${folder}/${name}`);
}

export async function deleteImage(
  folder: MediaFolder,
  url: string,
): Promise<void> {
  const prefix = `/api/uploads/${folder}/`;

  if (!url.startsWith(prefix)) return;

  const name = url.slice(prefix.length);

  if (!isValidMediaName(name)) return;

  const key = `${folder}/${name}`;

  const used = await references([key]);

  if (used.has(key)) return;

  await env.MEDIA.delete(key);
}


export async function uploadAndSaveImage<T>(
  folder: MediaFolder,
  buffer: Buffer,
  save: (url: string) => Promise<T>,
): Promise<T> {
  const url = await uploadImage(folder, buffer);

  try {
    return await save(url);
  } catch (error) {
    try {
      await deleteImage(folder, url);
    } catch (cleanupError) {
      console.error(
        "[media] Failed to clean up unreferenced image",
        cleanupError,
      );
    }

    throw error;
  }
}

export function isAllowedExternalImageUrl(value: string): boolean {
  const input = value.trim();

  if (!input || input.length > 2048) {
    return false;
  }

  try {
    const url = new URL(input);

    if (url.protocol !== "https:") {
      return false;
    }

    if (url.username || url.password) {
      return false;
    }

    const hostname = url.hostname.toLowerCase();

    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]" ||
      hostname.endsWith(".localhost") ||
      hostname === "beplannerltd.com" ||
      hostname.endsWith(".beplannerltd.com")
    ) {
      return false;
    }

    if (url.pathname.toLowerCase().startsWith("/api/uploads/")) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}