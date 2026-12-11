import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(
  value: number,
  opts?: { qualifier?: string | null },
): string {
  const gbp = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);

  const qualifier = opts?.qualifier ?? "pcm";

  return qualifier ? `${gbp} ${qualifier}` : gbp;
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return `${str.slice(0, length - 1).trimEnd()}…`;
}

/** Split a textarea value into trimmed, non-empty lines. */
export function toLines(value: FormDataEntryValue | null): string[] {
  if (typeof value !== "string") return [];
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/** Parse a "Key: Value" textarea into a record (used for opening hours). */
export function toKeyValueLines(value: FormDataEntryValue | null): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of toLines(value)) {
    const idx = line.indexOf(":");
    if (idx > 0) {
      out[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }
  return out;
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Sniffs the actual bytes of an uploaded file to determine whether it is a
 * valid image (JPEG, PNG, WebP, GIF, AVIF).
 */
export function sniffImageExtension(
  buffer: Buffer,
  fallbackFilename?: string,
  fallbackMime?: string,
): "jpg" | "png" | "webp" | "gif" | "avif" | null {
  // JPEG: starts with SOI marker 0xFF 0xD8
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    return "jpg";
  }
  // PNG: 0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "png";
  }
  // WebP: starts with "RIFF" and has "WEBP" at offset 8
  if (
    buffer.length >= 12 &&
    buffer.toString("latin1", 0, 4) === "RIFF" &&
    buffer.toString("latin1", 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  // GIF: "GIF87a" or "GIF89a"
  if (
    buffer.length >= 6 &&
    buffer.toString("latin1", 0, 3) === "GIF" &&
    (buffer.toString("latin1", 3, 6) === "87a" || buffer.toString("latin1", 3, 6) === "89a")
  ) {
    return "gif";
  }
  // AVIF: ftyp box with "avif" or "mif1"
  if (buffer.length >= 12 && buffer.toString("latin1", 4, 8) === "ftyp") {
    const brand = buffer.toString("latin1", 8, 12);
    if (brand.includes("avif") || brand.includes("mif1")) {
      return "avif";
    }
  }

  return null;
}
