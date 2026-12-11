import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db, enquiries } from "@/db/listings";
import {
  ENQUIRY_STATUS_LABELS,
  ENQUIRY_TYPE_LABELS,
} from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Flash } from "@/components/admin/flash";
import { Badge } from "@/components/ui";
import { requirePermission } from "src/lib/access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Enquiries",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

const statusTone = (status: string) =>
  status === "new" ? "brass" : status === "in_progress" ? "info" : status === "responded" ? "success" : "stone";

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requirePermission("enquiries.read");
  const params = await searchParams;
  const status = first(params.status);
  const type = first(params.type);
  const q = first(params.q).trim();

  const conditions = [];
  if (["new", "in_progress", "responded", "closed"].includes(status)) {
    conditions.push(eq(enquiries.status, status as never));
  }
  if (["landlord", "tenant", "viewing", "general"].includes(type)) {
    conditions.push(eq(enquiries.type, type as never));
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(enquiries.name, pattern),
        ilike(enquiries.email, pattern),
        ilike(enquiries.propertyReference, pattern),
      )!,
    );
  }

  const rows = await db.query.enquiries.findMany({
    where: conditions.length > 0 ? and(...conditions) : undefined,
    orderBy: [desc(enquiries.createdAt)],
    limit: 100,
    with: { property: true },
  });

  return (
    <>
      <Flash searchParams={params} />
      <AdminPageTitle
        title="Enquiries"
        description="Enquiries from the contact, landlord and viewing forms. Update the status as you respond."
      />

      <form
        method="get"
        action="/admin/enquiries"
        className="mb-6 flex flex-wrap items-end gap-3 rounded-card border border-line bg-card p-4 shadow-soft"
      >
        <div>
          <label htmlFor="ef-q" className="block text-xs font-medium text-muted">
            Search
          </label>
          <input
            id="ef-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Name, email or property reference"
            className="mt-1 block w-64 rounded-md border border-line bg-white px-3 py-2 text-sm shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
          />
        </div>
        <div>
          <label htmlFor="ef-status" className="block text-xs font-medium text-muted">
            Status
          </label>
          <select
            id="ef-status"
            name="status"
            defaultValue={status}
            className="mt-1 block rounded-md border border-line bg-white px-3 py-2 text-sm shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
          >
            <option value="">All</option>
            {Object.entries(ENQUIRY_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ef-type" className="block text-xs font-medium text-muted">
            Type
          </label>
          <select
            id="ef-type"
            name="type"
            defaultValue={type}
            className="mt-1 block rounded-md border border-line bg-white px-3 py-2 text-sm shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
          >
            <option value="">All</option>
            {Object.entries(ENQUIRY_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink-soft"
        >
          Filter
        </button>
        <Link
          href="/admin/enquiries"
          className="rounded-md border border-line bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-stone-soft"
        >
          Clear
        </Link>
      </form>

      {rows.length === 0 ? (
        <div className="rounded-card border border-dashed border-line bg-card p-12 text-center">
          <p className="font-serif text-lg font-medium text-ink">No enquiries found</p>
          <p className="mt-1 text-sm text-muted">New enquiries will appear here.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-card shadow-soft">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-stone-soft text-xs uppercase tracking-wider text-muted">
                <th scope="col" className="px-4 py-3 font-medium">
                  Enquiry
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Type
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Received
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Notified
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((enquiry) => (
                <tr key={enquiry.id} className="border-b border-line last:border-b-0">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/enquiries/${enquiry.id}`}
                      className="block hover:bg-stone-soft/60 -mx-2 px-2 py-1"
                    >
                      <p className="font-medium text-ink">{enquiry.name}</p>
                      <p className="truncate text-xs text-muted">
                        {enquiry.email}
                        {enquiry.propertyReference ? ` · Ref ${enquiry.propertyReference}` : ""}
                      </p>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {ENQUIRY_TYPE_LABELS[enquiry.type]}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={statusTone(enquiry.status) as never}>
                      {ENQUIRY_STATUS_LABELS[enquiry.status]}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted">{formatDate(enquiry.createdAt)}</td>
                  <td className="px-4 py-3">
                    {enquiry.emailSent ? (
                      <Badge tone="success">Email sent</Badge>
                    ) : (
                      <Badge tone="stone">Stored only</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
