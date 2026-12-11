import { requirePermission } from "@/lib/access";
import { auditLog } from "@/lib/audit";
import {  report,  removeUnused,} from "@/lib/media";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

async function cleanup(form: FormData) {
  "use server";

  const user = await requirePermission("media.cleanup");

  const key = String(form.get("key") ?? "");
  const version = String(form.get("version") ?? "");

  const ok =
    form.get("confirm") === key &&
    (await removeUnused(key, version));

  if (ok) {
    await auditLog(
      user,
      "media.cleanup",
      "media",
      null,
      { key },
    );
  }

  redirect(
    "/admin/media?result=" +
      (ok ? "removed" : "skipped"),
  );
}

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<{
    cursor?: string;
    result?: string;
  }>;
}) {
  await requirePermission("media.cleanup");

  const { cursor, result } = await searchParams;
  const data = await report(cursor);

  return (
    <main className="min-w-0 space-y-5">
      <h1 className="text-2xl font-semibold">
        Media review
      </h1>

      {result && (
        <p>
          {result === "removed"
            ? "File removed."
            : "No file removed."}
        </p>
      )}

      <p>
        This page covers {data.scanned} managed files
        ({data.bytes} bytes).{" "}
        {data.unused.length} possible unused files
        ({data.unusedBytes} bytes).
      </p>

      <p>
        Check other uses first. Deletion is permanent.
        Files under seven days old are protected.
      </p>

      {data.unused.map((object) => (
        <section
          key={object.key}
          className="space-y-2 rounded border p-4"
        >
          <p className="break-all">
            {object.key}
          </p>

          <p>
            {object.size} bytes ·{" "}
            {object.uploaded.toISOString()}
          </p>

          {object.uploaded.getTime() <= data.deletionCutoff && (
            <form
              action={cleanup}
              className="flex flex-wrap gap-3"
            >
              <input
                type="hidden"
                name="key"
                value={object.key}
              />

              <input
                type="hidden"
                name="version"
                value={object.version}
              />

              <input
                name="confirm"
                required
                aria-label="Confirm file key"
                placeholder="Paste the full key to confirm"
                className="min-w-0 border p-2"
              />

              <button className="text-red-800">
                Delete permanently
              </button>
            </form>
          )}
        </section>
      ))}

      {data.next && (
        <a
          href={
            "/admin/media?cursor=" +
            encodeURIComponent(data.next)
          }
        >
          Next page
        </a>
      )}
    </main>
  );
}