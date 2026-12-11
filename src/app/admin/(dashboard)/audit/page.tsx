import type { Metadata } from "next";
import { env } from "cloudflare:workers";
import { formatDate } from "@/lib/utils";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Badge } from "@/components/ui";
import { requirePermission } from "src/lib/access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Audit log",
  robots: { index: false, follow: false },
};

export default async function AdminAuditPage() {
  await requirePermission("audit.read");

  const { results: rows } = await env.DB.prepare(`
    SELECT
      id,
      created_at AS createdAt,
      user_email AS userEmail,
      action,
      entity,
      entity_id AS entityId,
      details,
      ip_address AS ipAddress
    FROM audit_logs
    ORDER BY created_at DESC
    LIMIT 100
  `).all<{
    id: string;
    createdAt: number;
    userEmail: string | null;
    action: string;
    entity: string;
    entityId: string | null;
    details: string;
    ipAddress: string | null;
  }>();

  return (
    <>
      <AdminPageTitle
        title="Audit log"
        description="Important administrative changes, newest first. Admin access only."
      />
      {rows.length === 0 ? (
        <div className="rounded-card border border-dashed border-line bg-card p-12 text-center">
          <p className="font-serif text-lg font-medium text-ink">No activity yet</p>
          <p className="mt-1 text-sm text-muted">
            Administrative changes are recorded here automatically.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-card shadow-soft">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-stone-soft text-xs uppercase tracking-wider text-muted">
                <th scope="col" className="px-4 py-3 font-medium">
                  When
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  User
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Action
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Entity
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Details
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  IP
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-line last:border-b-0">
                  <td className="px-4 py-3 text-muted whitespace-nowrap">
                    {formatDate(new Date(row.createdAt))}
                  </td>
                  <td className="px-4 py-3 text-muted">{row.userEmail ?? "—"}</td>
                  <td className="px-4 py-3">
                    <Badge tone="stone">{row.action}</Badge>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {row.entity}
                    {row.entityId ? (
                      <span className="block font-mono text-xs text-muted/70">
                        {row.entityId.slice(0, 8)}…
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    <pre className="max-w-xs overflow-x-auto whitespace-pre-wrap rounded bg-stone-soft p-2">
                      {row.details}
                    </pre>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">{row.ipAddress ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
