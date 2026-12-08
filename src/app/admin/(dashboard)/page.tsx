import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, inArray, type SQL } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { articles, enquiries, packages, properties } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import {
  AVAILABILITY_LABELS,
  ENQUIRY_STATUS_LABELS,
  ENQUIRY_TYPE_LABELS,
} from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Flash } from "@/components/admin/flash";
import { Badge, Card } from "@/components/ui";
import { Button } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin dashboard",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function countWhere(table: PgTable, where?: SQL) {
  const [row] = await db.select({ n: count() }).from(table).where(where);
  return Number(row?.n ?? 0);
}

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const user = await requireUser();

  const [
    totalProperties,
    publishedProperties,
    letProperties,
    draftProperties,
    newEnquiries,
    totalEnquiries,
    publishedArticles,
    draftArticles,
    activePackages,
    recentEnquiries,
    recentArticles,
    recentProperties,
    onHoldProperties,
    letPropertiesList,
  ] = await Promise.all([
    countWhere(properties),
    countWhere(properties, eq(properties.availability, "published")),
    countWhere(properties, eq(properties.availability, "let")),
    countWhere(
      properties,
      and(eq(properties.availability, "draft"), eq(properties.availability, "draft")),
    ),
    countWhere(enquiries, eq(enquiries.status, "new")),
    countWhere(enquiries),
    countWhere(articles, eq(articles.status, "published")),
    countWhere(articles, eq(articles.status, "draft")),
    countWhere(packages, eq(packages.isActive, true)),
    db.query.enquiries.findMany({
      orderBy: [desc(enquiries.createdAt)],
      limit: 5,
    }),
    db.query.articles.findMany({
      orderBy: [desc(articles.createdAt)],
      limit: 5,
      with: { author: true },
    }),
    // Newly uploaded rental listings
    db.query.properties.findMany({
      orderBy: [desc(properties.createdAt)],
      limit: 5,
    }),
    // On hold: drafts and withdrawn listings
    db.query.properties.findMany({
      where: inArray(properties.availability, ["draft", "withdrawn"]),
      orderBy: [desc(properties.updatedAt)],
      limit: 5,
    }),
    // Let agreed
    db.query.properties.findMany({
      where: eq(properties.availability, "let"),
      orderBy: [desc(properties.updatedAt)],
      limit: 5,
    }),
  ]);

  const stats = [
    { label: "Total listings", value: totalProperties, href: "/admin/properties" },
    { label: "Published (to let)", value: publishedProperties, href: "/admin/properties?availability=published" },
    { label: "Let agreed", value: letProperties, href: "/admin/properties?availability=let" },
    { label: "Drafts (on hold)", value: draftProperties, href: "/admin/properties?availability=draft" },
    { label: "New enquiries", value: newEnquiries, href: "/admin/enquiries?status=new" },
    { label: "Total enquiries", value: totalEnquiries, href: "/admin/enquiries" },
    { label: "Published articles", value: publishedArticles, href: "/admin/articles?status=published" },
    { label: "Draft articles", value: draftArticles, href: "/admin/articles?status=draft" },
    { label: "Active packages", value: activePackages, href: "/admin/packages" },
  ];

  return (
    <>
      <Flash searchParams={params} />
      <AdminPageTitle
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        description="An overview of rental listings, enquiries and content."
        actions={
          <>
            <Button href="/admin/properties/new" variant="primary" size="sm">
              New property
            </Button>
            <Button href="/admin/articles/new" variant="outline" size="sm">
              New article
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="group">
            <Card className="transition-all duration-150 group-hover:-translate-y-0.5 group-hover:shadow-lift">
              <p className="text-3xl font-semibold text-ink">{stat.value}</p>
              <p className="mt-1 text-sm text-muted group-hover:text-ink">{stat.label}</p>
            </Card>
          </Link>
        ))}
      </div>

      {/* Listings overview: newly uploaded, on hold, let agreed */}
      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {[
          {
            title: "Newly uploaded",
            description: "The latest rental listings added to the system",
            items: recentProperties,
            href: "/admin/properties",
            empty: "No listings yet.",
          },
          {
            title: "On hold",
            description: "Drafts and withdrawn listings — not publicly visible",
            items: onHoldProperties,
            href: "/admin/properties?availability=draft",
            empty: "Nothing on hold.",
          },
          {
            title: "Let agreed",
            description: "Properties currently agreed or let",
            items: letPropertiesList,
            href: "/admin/properties?availability=let",
            empty: "Nothing let yet.",
          },
        ].map((section) => (
          <Card key={section.title}>
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-medium text-ink">{section.title}</h2>
              <Link
                href={section.href}
                className="text-sm font-medium text-brass-deep hover:underline"
              >
                View all
              </Link>
            </div>
            <p className="mt-1 text-xs text-muted">{section.description}</p>
            {section.items.length === 0 ? (
              <p className="mt-4 text-sm text-muted">{section.empty}</p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {section.items.map((property) => (
                  <li key={property.id}>
                    <Link
                      href={`/admin/properties/${property.id}`}
                      className="flex items-center justify-between gap-4 py-3 -mx-2 px-2 hover:bg-stone-soft/60"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{property.title}</p>
                        <p className="truncate text-xs text-muted">
                          {property.reference} · {property.city} {property.postcode}
                        </p>
                      </div>
                      <Badge
                        tone={
                          property.availability === "published"
                            ? "success"
                            : property.availability === "let"
                              ? "info"
                              : property.availability === "withdrawn"
                                ? "danger"
                                : "brass"
                        }
                      >
                        {AVAILABILITY_LABELS[property.availability]}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-medium text-ink">Recent enquiries</h2>
            <Link
              href="/admin/enquiries"
              className="text-sm font-medium text-brass-deep hover:underline"
            >
              View all
            </Link>
          </div>
          {recentEnquiries.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No enquiries yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {recentEnquiries.map((enquiry) => (
                <li key={enquiry.id}>
                  <Link
                    href={`/admin/enquiries/${enquiry.id}`}
                    className="flex items-center justify-between gap-4 py-3 hover:bg-stone-soft/60 -mx-2 px-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{enquiry.name}</p>
                      <p className="truncate text-xs text-muted">
                        {ENQUIRY_TYPE_LABELS[enquiry.type]} · {formatDate(enquiry.createdAt)}
                      </p>
                    </div>
                    <Badge
                      tone={
                        enquiry.status === "new"
                          ? "brass"
                          : enquiry.status === "responded"
                            ? "success"
                            : enquiry.status === "closed"
                              ? "stone"
                              : "info"
                      }
                    >
                      {ENQUIRY_STATUS_LABELS[enquiry.status]}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-medium text-ink">Latest articles</h2>
            <Link
              href="/admin/articles"
              className="text-sm font-medium text-brass-deep hover:underline"
            >
              View all
            </Link>
          </div>
          {recentArticles.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No articles yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {recentArticles.map((article) => (
                <li key={article.id}>
                  <Link
                    href={`/admin/articles/${article.id}`}
                    className="flex items-center justify-between gap-4 py-3 hover:bg-stone-soft/60 -mx-2 px-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{article.title}</p>
                      <p className="truncate text-xs text-muted">
                        {article.category}
                        {article.author?.name ? ` · ${article.author.name}` : ""}
                      </p>
                    </div>
                    <Badge tone={article.status === "published" ? "success" : "stone"}>
                      {article.status === "published" ? "Published" : "Draft"}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="font-serif text-lg font-medium text-ink">Quick actions</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button href="/admin/properties/new" variant="outline" size="sm">
            Add a property
          </Button>
          <Button href="/admin/packages" variant="outline" size="sm">
            Edit landlord packages
          </Button>
          <Button href="/admin/enquiries" variant="outline" size="sm">
            Review enquiries
          </Button>
          <Button href="/admin/articles/new" variant="outline" size="sm">
            Write an article
          </Button>
          <Button href="/" variant="ghost" size="sm">
            View public site
          </Button>
        </div>
      </Card>
    </>
  );
}
