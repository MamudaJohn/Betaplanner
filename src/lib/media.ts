import { env } from "cloudflare:workers";

const pattern =
  /^(properties|articles)\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.(jpg|png|webp|gif|avif)$/;

const week = 7 * 86400000;

export async function references(keys: string[]) {
  const rows = await env.DB.prepare(`
    SELECT j.value AS key
    FROM json_each(?) j

    WHERE EXISTS (
      SELECT 1 FROM property_images
      WHERE instr(url, j.value)
    )

    OR EXISTS (
      SELECT 1 FROM articles
      WHERE instr(featured_image, j.value)
         OR instr(body, j.value)
    )

    OR EXISTS (
      SELECT 1 FROM settings
      WHERE instr(logo_url, j.value)
    )

    OR EXISTS (
      SELECT 1 FROM properties
      WHERE instr(description, j.value)
    )
  `)
    .bind(JSON.stringify(keys))
    .all<{ key: string }>();

  return new Set(
    rows.results.map((row) => row.key),
  );
}

export async function report(cursor?: string) {
  const page = await env.MEDIA.list({
    limit: 50,
    cursor,
  });

  const objects = page.objects.filter((object) =>
    pattern.test(object.key),
  );

  const used = await references(
    objects.map((object) => object.key),
  );

  const unused = objects.filter(
    (object) => !used.has(object.key),
  );

  const deletionCutoff = Date.now() - week;

  return {
    deletionCutoff,
    scanned: objects.length,
    bytes: objects.reduce(
      (total, object) => total + object.size,
      0,
    ),

    unusedBytes: unused.reduce(
      (total, object) => total + object.size,
      0,
    ),

    unused,

    next: page.truncated ? page.cursor : null,
  };
}

export async function removeUnused(
  key: string,
  version: string,
) {
  if (!pattern.test(key)) {
    return false;
  }

  const object = await env.MEDIA.head(key);

  if (
    !object ||
    object.version !== version ||
    Date.now() - object.uploaded.getTime() < week
  ) {
    return false;
  }

  const used = await references([key]);

  if (used.has(key)) {
    return false;
  }

  await env.MEDIA.delete(key);

  return true;
}