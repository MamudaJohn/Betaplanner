import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, enquiries } from "@/db/listings";
import { ENQUIRY_STATUS_LABELS, ENQUIRY_TYPE_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Flash } from "@/components/admin/flash";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { Badge, Card } from "@/components/ui";
import { updateEnquiryStatusAction, deleteEnquiryAction } from "@/lib/actions/admin-enquiries";
import { TrashIcon } from "@/components/icons";
import { requirePermission } from "src/lib/access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Enquiry details",
  robots: { index: false, follow: false },
};

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminEnquiryDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  await requirePermission("enquiries.read");
  const { id } = await params;
  const sp = await searchParams;

  const enquiry = await db.query.enquiries.findFirst({
    where: eq(enquiries.id, id),
    with: { property: true },
  });
  if (!enquiry) notFound();

  const rows: { label: string; value?: string | null }[] = [
    { label: "Type", value: ENQUIRY_TYPE_LABELS[enquiry.type] },
    { label: "Name", value: enquiry.name },
    { label: "Email", value: enquiry.email },
    { label: "Phone", value: enquiry.phone || "—" },
    { label: "Property reference", value: enquiry.propertyReference || "—" },
    { label: "Property postcode", value: enquiry.postcode || "—" },
    { label: "Number of properties", value: enquiry.numberOfProperties ? String(enquiry.numberOfProperties) : "—" },
    { label: "Desired service", value: enquiry.desiredService || "—" },
    { label: "Preferred contact", value: enquiry.preferredContactMethod || "—" },
    { label: "Source", value: enquiry.source },
    { label: "Received", value: formatDate(enquiry.createdAt) },
    { label: "IP address", value: enquiry.ipAddress || "—" },
    { label: "Agency notified by email", value: enquiry.emailSent ? "Yes" : "No — stored in the dashboard only" },
  ];

  return (
    <>
      <Flash searchParams={sp} />
      <AdminPageTitle
        title={`Enquiry from ${enquiry.name}`}
        description={`Received ${formatDate(enquiry.createdAt)}`}
        actions={
          <ConfirmSubmit
            action={deleteEnquiryAction.bind(null, enquiry.id)}
            message="Delete this enquiry? This cannot be undone."
            className="inline-flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800 hover:bg-red-100"
          >
            <TrashIcon className="h-4 w-4" />
            Delete
          </ConfirmSubmit>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <Card>
          <h2 className="font-serif text-lg font-medium text-ink">Message</h2>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-muted">
            {enquiry.message || "—"}
          </p>
          <dl className="mt-6 grid gap-x-6 gap-y-3 border-t border-line pt-6 sm:grid-cols-2">
            {rows.map((row) => (
              <div key={row.label}>
                <dt className="text-xs uppercase tracking-wider text-muted">{row.label}</dt>
                <dd className="mt-0.5 text-sm font-medium text-ink">{row.value}</dd>
              </div>
            ))}
          </dl>
          {enquiry.property ? (
            <div className="mt-6 rounded-md border border-line bg-stone-soft p-4">
              <p className="text-xs uppercase tracking-wider text-muted">Linked property</p>
              <Link
                href={`/admin/properties/${enquiry.property.id}`}
                className="mt-1 block font-medium text-ink hover:text-brass-deep hover:underline"
              >
                {enquiry.property.title}
              </Link>
              <p className="text-xs text-muted">
                {enquiry.property.reference} · {enquiry.property.city} {enquiry.property.postcode}
              </p>
            </div>
          ) : null}
        </Card>

        <Card>
          <h2 className="font-serif text-lg font-medium text-ink">Status</h2>
          <p className="mt-1 text-sm text-muted">
            Current status:{" "}
            <Badge tone={enquiry.status === "new" ? "brass" : enquiry.status === "responded" ? "success" : "info"}>
              {ENQUIRY_STATUS_LABELS[enquiry.status]}
            </Badge>
          </p>
          <form
            action={updateEnquiryStatusAction.bind(null, enquiry.id)}
            className="mt-5 space-y-4"
          >
            <div>
              <label htmlFor="status" className="block text-sm font-medium text-ink">
                Update status
              </label>
              <select
                id="status"
                name="status"
                defaultValue={enquiry.status}
                className="mt-1.5 block w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
              >
                {Object.entries(ENQUIRY_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-md bg-ink px-5 py-2.5 text-sm font-medium tracking-wide text-white transition-colors hover:bg-ink-soft"
            >
              Save status
            </button>
          </form>
          <div className="mt-6 space-y-2 border-t border-line pt-6 text-sm">
            <p className="font-medium text-ink">Reply directly</p>
            <p>
              <a
                href={`mailto:${enquiry.email}`}
                className="text-brass-deep hover:underline"
              >
                {enquiry.email}
              </a>
            </p>
            {enquiry.phone ? (
              <p>
                <a href={`tel:${enquiry.phone.replace(/\s+/g, "")}`} className="text-brass-deep hover:underline">
                  {enquiry.phone}
                </a>
              </p>
            ) : null}
          </div>
          <p className="mt-6 text-xs leading-relaxed text-muted">
            Enquiries are retained for 24 months in line with our privacy notice, then deleted or
            anonymised.
          </p>
        </Card>
      </div>
    </>
  );
}
