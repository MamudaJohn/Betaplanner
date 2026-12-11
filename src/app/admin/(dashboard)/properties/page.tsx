import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq, like, or } from "drizzle-orm";
import { db, properties, propertyImages } from "@/db/listings";
import { requirePermission } from "@/lib/access";
import { AVAILABILITY_LABELS } from "@/lib/constants";
import { formatDate, formatPrice } from "@/lib/utils";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Flash } from "@/components/admin/flash";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { Badge, Button } from "@/components/ui";
import { deletePropertyAction, setPropertyAvailabilityAction } from "@/lib/actions/admin-properties";
import { PencilIcon, PlusIcon, TrashIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rental Properties",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

const AVAILABILITY_FILTERS = ["", "draft", "published", "let", "withdrawn"];

const badgeTone = (availability: string) =>
  availability === "published"
    ? "success"
    : availability === "let"
      ? "info"
      : availability === "withdrawn"
        ? "danger"
        : "brass";

export default async function AdminPropertiesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requirePermission("properties.read");
  const params = await searchParams;
  const availability = first(params.availability);
  const q = first(params.q).trim();

  const conditions = [];
  if (availability && AVAILABILITY_FILTERS.includes(availability)) {
    conditions.push(eq(properties.availability, availability as never));
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        like(properties.title, pattern),
        like(properties.reference, pattern),
        like(properties.postcode, pattern),
      )!,
    );
  }

  const rows = await db.query.properties.findMany({
    where: conditions.length > 0 ? and(...conditions) : undefined,
    with: { images: { orderBy: [asc(propertyImages.sortOrder), asc(propertyImages.createdAt)] } },
    orderBy: [desc(properties.updatedAt)],
    limit: 100,
  });

  return (
    <>
      <Flash searchParams={params} />
      <AdminPageTitle
        title="Rental Properties"
        description="Create, edit and manage rental listings. Only published properties appear on the public site."
        actions={
          <Button href="/admin/properties/new" variant="primary" size="sm">
            <PlusIcon className="h-4 w-4" />
            New property
          </Button>
        }
      />

      <form
        method="get"
        action="/admin/properties"
        className="mb-6 flex flex-wrap items-end gap-3 rounded-card border border-line bg-card p-4 shadow-soft"
      >
        <div>
          <label htmlFor="af-q" className="block text-xs font-medium text-muted">
            Search
          </label>
          <input
            id="af-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Reference, title or postcode"
            className="mt-1 block w-64 rounded-md border border-line bg-white px-3 py-2 text-sm shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
          />
        </div>
        <div>
          <label htmlFor="af-availability" className="block text-xs font-medium text-muted">
            Availability
          </label>
          <select
            id="af-availability"
            name="availability"
            defaultValue={availability}
            className="mt-1 block rounded-md border border-line bg-white px-3 py-2 text-sm shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
          >
            <option value="">All statuses</option>
            {AVAILABILITY_FILTERS.filter(Boolean).map((a) => (
              <option key={a} value={a}>
                {AVAILABILITY_LABELS[a]}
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
          href="/admin/properties"
          className="rounded-md border border-line bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-stone-soft"
        >
          Clear
        </Link>
      </form>

      {rows.length === 0 ? (
        <div className="rounded-card border border-dashed border-line bg-card p-12 text-center">
          <p className="font-serif text-lg font-medium text-ink">No rental properties found</p>
          <p className="mt-1 text-sm text-muted">
            Create your first rental listing, or adjust the filters above.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-card shadow-soft">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-stone-soft text-xs uppercase tracking-wider text-muted">
                <th scope="col" className="px-4 py-3 font-medium">
                  Property
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Availability
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Rent
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Updated
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((property) => {
                const main = property.images.find((i) => i.isMain) ?? property.images[0];
                return (
                  <tr key={property.id} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-16 shrink-0 overflow-hidden rounded-md bg-stone-soft">
                          {main ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={main.url}
                              alt=""
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">{property.title}</p>
                          <p className="truncate text-xs text-muted">
                            {property.reference} · {property.city} {property.postcode}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="brass">To let</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={badgeTone(property.availability) as never}>
                        {AVAILABILITY_LABELS[property.availability]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-medium text-ink">
                      {formatPrice(property.price, {
                        qualifier: property.priceQualifier,
                      })}
                    </td>
                    <td className="px-4 py-3 text-muted">{formatDate(property.updatedAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {property.availability !== "published" ? (
                          <form
                            action={setPropertyAvailabilityAction.bind(null, property.id, "published")}
                          >
                            <button
                              type="submit"
                              className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                            >
                              Publish
                            </button>
                          </form>
                        ) : null}
                        {property.availability === "published" ? (
                          <form
                            action={setPropertyAvailabilityAction.bind(null, property.id, "let")}
                          >
                            <button
                              type="submit"
                              className="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100"
                            >
                              Mark let
                            </button>
                          </form>
                        ) : null}
                        {property.availability !== "draft" &&
                        property.availability !== "withdrawn" ? (
                          <form
                            action={setPropertyAvailabilityAction.bind(
                              null,
                              property.id,
                              "withdrawn",
                            )}
                          >
                            <button
                              type="submit"
                              className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
                            >
                              Withdraw
                            </button>
                          </form>
                        ) : null}
                        <Link
                          href={`/admin/properties/${property.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-stone-soft"
                        >
                          <PencilIcon className="h-3.5 w-3.5" />
                          Edit
                        </Link>
                        <ConfirmSubmit
                          action={deletePropertyAction.bind(null, property.id)}
                          message={`Delete ${property.reference}? This removes the listing and its images.`}
                          className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100"
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                          Delete
                        </ConfirmSubmit>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
