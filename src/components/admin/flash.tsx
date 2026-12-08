import { CheckCircleIcon } from "@/components/icons";
import { FormAlert } from "@/components/ui";

/** Renders ?msg= / ?err= / ?error= query feedback after admin redirects. */
export function Flash({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const get = (key: string) =>
    typeof searchParams[key] === "string" ? (searchParams[key] as string) : undefined;
  const msg = get("msg") ?? (get("saved") ? "Saved." : undefined) ?? (get("reset") ? "Password updated — please sign in." : undefined);
  const err = get("err") ?? get("error");
  if (err === "forbidden") {
    return (
      <div className="mb-6">
        <FormAlert>You don&apos;t have permission to view that page.</FormAlert>
      </div>
    );
  }
  return (
    <>
      {msg ? (
        <div className="mb-6 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircleIcon className="h-4 w-4 shrink-0" />
          {msg}
        </div>
      ) : null}
      {err ? (
        <div className="mb-6">
          <FormAlert>{err}</FormAlert>
        </div>
      ) : null}
    </>
  );
}
