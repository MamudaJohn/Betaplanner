import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, count, desc, eq, gte, ilike, lte, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { properties, propertyImages } from "@/db/schema";
import { AVAILABILITY_OPTIONS, PROPERTY_TYPES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Button, Container, Section } from "@/components/ui";
import { PropertyCard, type PropertyWithImages } from "@/components/property-card";
import { PageBanner } from "@/components/page-banner";
import { SearchIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rental Properties in London",
  description:
    "Search homes to rent across London. Filter by neighbourhood, monthly rent, bedrooms and property type — all listings verified by Betaplanner.",
  alternates: { canonical: "/properties" },
};

const PAGE_SIZE = 9;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

function toInt(value: string, fallback?: number): number | undefined {
  const n = Number.parseInt(value, 10);
  return Number.isNaN(n) ? fallback : n;
}

const BEDROOM_OPTIONS = [
  { value: "", label: "Any beds" },
  { value: "1", label: "1+ bedroom" },
  { value: "2", label: "2+ bedrooms" },
  { value: "3", label: "3+ bedrooms" },
  { value: "4", label: "4+ bedrooms" },
];

const MAX_RENT_OPTIONS = [
  { value: "", label: "Any rent" },
  { value: "1750", label: "Up to £1,750 pcm" },
  { value: "2500", label: "Up to £2,500 pcm" },
  { value: "3500", label: "Up to £3,500 pcm" },
  { value: "5000", label: "Up to £5,000 pcm" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Rent: low to high" },
  { value: "price-desc", label: "Rent: high to low" },
  { value: "bedrooms-desc", label: "Most bedrooms" },
];

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const q = first(params.q).trim();
  const availability = first(params.availability) || "published";
  const propertyType = first(params.propertyType);
  const minPrice = toInt(first(params.minPrice));
  const maxPrice = toInt(first(params.maxPrice));
  const bedrooms = toInt(first(params.bedrooms));
  const sort = first(params.sort) || "newest";
  const page = Math.max(1, toInt(first(params.page), 1) ?? 1);

  const conditions: SQL[] = [];
  if (availability === "published" || availability === "let") {
    conditions.push(eq(properties.availability, availability));
  } else {
    conditions.push(eq(properties.availability, "published"));
  }
  if (propertyType) {
    conditions.push(eq(properties.propertyType, propertyType));
  }
  if (bedrooms && bedrooms > 0) {
    conditions.push(gte(properties.bedrooms, bedrooms));
  }
  if (minPrice && minPrice > 0) {
    conditions.push(gte(properties.price, minPrice));
  }
  if (maxPrice && maxPrice > 0) {
    conditions.push(lte(properties.price, maxPrice));
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(properties.title, pattern),
        ilike(properties.addressLine1, pattern),
        ilike(properties.addressLine2, pattern),
        ilike(properties.city, pattern),
        ilike(properties.postcode, pattern),
      )!,
    );
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const orderBy =
    sort === "price-asc"
      ? [asc(properties.price)]
      : sort === "price-desc"
        ? [desc(properties.price)]
        : sort === "bedrooms-desc"
          ? [desc(properties.bedrooms), desc(properties.price)]
          : [desc(properties.publishedAt), desc(properties.createdAt)];

  const [{ value: total }] = await db
    .select({ value: count() })
    .from(properties)
    .where(where);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const rows = (await db.query.properties.findMany({
    where,
    with: { images: { orderBy: [asc(propertyImages.sortOrder), asc(propertyImages.createdAt)] } },
    orderBy,
    limit: PAGE_SIZE,
    offset: (currentPage - 1) * PAGE_SIZE,
  })) as PropertyWithImages[];

  const queryString = (overrides: Record<string, string | number | undefined>) => {
    const usp = new URLSearchParams();
    const base: Record<string, string | undefined> = {
      q: q || undefined,
      availability: availability === "published" ? undefined : availability,
      propertyType: propertyType || undefined,
      minPrice: minPrice ? String(minPrice) : undefined,
      maxPrice: maxPrice ? String(maxPrice) : undefined,
      bedrooms: bedrooms ? String(bedrooms) : undefined,
      sort: sort === "newest" ? undefined : sort,
    };
    for (const [key, value] of Object.entries({ ...base, ...overrides })) {
      if (value !== undefined && value !== "") usp.set(key, String(value));
    }
    const qs = usp.toString();
    return qs ? `/properties?${qs}` : "/properties";
  };

  const filtersActive = Boolean(
    q ||
      availability !== "published" ||
      propertyType ||
      minPrice ||
      maxPrice ||
      bedrooms ||
      sort !== "newest",
  );

  return (
    <>
      <PageBanner
        eyebrow="London Lettings"
        title="Rental properties in London"
        lede="Browse our curated portfolio of residential homes to rent across prime London neighbourhoods. Every property is fully compliant and managed with care."
        crumbs={[{ label: "Properties" }]}
      />

      <Section className="pb-16 pt-8 sm:pt-10">
        <Container>
          {/* Elevated Filter Card */}
          <form
            method="get"
            action="/properties"
            role="search"
            aria-label="Filter properties"
            className="rounded-card border border-line bg-card p-5 shadow-soft sm:p-6"
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
              <div className="lg:col-span-2">
                <label htmlFor="f-q" className="mb-1.5 block text-[0.7rem] font-semibold uppercase tracking-wider text-muted">
                  Area or postcode
                </label>
                <input
                  id="f-q"
                  name="q"
                  type="search"
                  defaultValue={q}
                  placeholder="e.g. Shoreditch, Islington, E2…"
                  className="block h-11 w-full rounded-md border border-line bg-white px-3.5 text-sm text-ink placeholder:text-muted/60 shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
                />
              </div>

              <div>
                <label htmlFor="f-type" className="mb-1.5 block text-[0.7rem] font-semibold uppercase tracking-wider text-muted">
                  Property type
                </label>
                <select
                  id="f-type"
                  name="propertyType"
                  defaultValue={propertyType}
                  className="block h-11 w-full appearance-none rounded-md border border-line bg-white px-3.5 text-sm text-ink shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
                >
                  <option value="">Any type</option>
                  {PROPERTY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="f-beds" className="mb-1.5 block text-[0.7rem] font-semibold uppercase tracking-wider text-muted">
                  Bedrooms
                </label>
                <select
                  id="f-beds"
                  name="bedrooms"
                  defaultValue={bedrooms ? String(bedrooms) : ""}
                  className="block h-11 w-full appearance-none rounded-md border border-line bg-white px-3.5 text-sm text-ink shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
                >
                  {BEDROOM_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="f-max" className="mb-1.5 block text-[0.7rem] font-semibold uppercase tracking-wider text-muted">
                  Max rent
                </label>
                <select
                  id="f-max"
                  name="maxPrice"
                  defaultValue={maxPrice ? String(maxPrice) : ""}
                  className="block h-11 w-full appearance-none rounded-md border border-line bg-white px-3.5 text-sm text-ink shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
                >
                  {MAX_RENT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="f-sort" className="mb-1.5 block text-[0.7rem] font-semibold uppercase tracking-wider text-muted">
                  Sort by
                </label>
                <select
                  id="f-sort"
                  name="sort"
                  defaultValue={sort}
                  className="block h-11 w-full appearance-none rounded-md border border-line bg-white px-3.5 text-sm text-ink shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-6 lg:justify-between pt-2 border-t border-line/60">
                <div className="flex items-center gap-3">
                  <label htmlFor="f-availability" className="text-xs font-medium text-muted">
                    Show:
                  </label>
                  <select
                    id="f-availability"
                    name="availability"
                    defaultValue={availability}
                    className="h-9 rounded-md border border-line bg-stone-soft/50 px-2.5 text-xs text-ink shadow-sm focus:border-brass-deep focus:outline-none"
                  >
                    {AVAILABILITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-ink px-5 text-sm font-medium tracking-wide text-white transition-colors hover:bg-ink-soft"
                  >
                    <SearchIcon className="h-4 w-4 text-brass" />
                    Search
                  </button>
                  {filtersActive ? (
                    <Link
                      href="/properties"
                      className="inline-flex h-10 items-center justify-center rounded-md border border-line bg-card px-4 text-sm font-medium text-ink transition-colors hover:border-ink hover:bg-stone-soft"
                    >
                      Clear all
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          </form>

          {/* Results Summary Bar */}
          <div className="mt-8 flex items-center justify-between gap-4 border-b border-line pb-4">
            <p className="text-sm text-muted font-medium" aria-live="polite">
              {total === 0
                ? "No properties match your search"
                : `${total} propert${total === 1 ? "y" : "ies"} to rent`}
              {currentPage > 1 ? ` — page ${currentPage} of ${totalPages}` : ""}
            </p>
            {filtersActive && total > 0 ? (
              <Link
                href="/properties"
                className="text-xs font-medium text-brass-deep hover:underline underline-offset-4"
              >
                Reset filters
              </Link>
            ) : null}
          </div>

          {/* Properties Grid */}
          {rows.length > 0 ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((property) => (
                <PropertyCard key={property.id} property={property} className="h-full" />
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-card border border-dashed border-line bg-card p-12 text-center shadow-soft">
              <p className="font-serif text-xl font-medium text-ink">No rental properties found</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted leading-relaxed">
                Try widening your search — remove a filter, or search a broader area. New homes
                are added regularly by our lettings team.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {filtersActive ? (
                  <Button href="/properties" variant="outline">
                    Clear all filters
                  </Button>
                ) : null}
                <Button href="/contact" variant="primary">
                  Register your requirements
                </Button>
              </div>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 ? (
            <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-2">
              {currentPage > 1 ? (
                <Link
                  href={queryString({ page: currentPage - 1 })}
                  rel="prev"
                  className="inline-flex h-10 items-center rounded-md border border-line bg-card px-4 text-sm font-medium text-ink transition-colors hover:border-ink hover:bg-stone-soft"
                >
                  Previous
                </Link>
              ) : null}
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(
                  (n) =>
                    n === 1 ||
                    n === totalPages ||
                    (n >= currentPage - 1 && n <= currentPage + 1),
                )
                .map((n, i, arr) => (
                  <span key={n} className="inline-flex items-center">
                    {i > 0 && arr[i - 1] !== n - 1 ? (
                      <span className="px-2 text-muted" aria-hidden="true">
                        …
                      </span>
                    ) : null}
                    <Link
                      href={queryString({ page: n })}
                      aria-current={n === currentPage ? "page" : undefined}
                      className={cn(
                        "inline-flex h-10 min-w-10 items-center justify-center rounded-md px-3 text-sm font-medium transition-colors",
                        n === currentPage
                          ? "bg-ink text-white"
                          : "border border-line bg-card text-ink hover:border-ink hover:bg-stone-soft",
                      )}
                    >
                      {n}
                    </Link>
                  </span>
                ))}
              {currentPage < totalPages ? (
                <Link
                  href={queryString({ page: currentPage + 1 })}
                  rel="next"
                  className="inline-flex h-10 items-center rounded-md border border-line bg-card px-4 text-sm font-medium text-ink transition-colors hover:border-ink hover:bg-stone-soft"
                >
                  Next
                </Link>
              ) : null}
            </nav>
          ) : null}
        </Container>
      </Section>
    </>
  );
}
