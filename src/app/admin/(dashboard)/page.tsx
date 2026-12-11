import type { Metadata } from "next";
import Link from "next/link";
import { env } from "cloudflare:workers";
import {  AVAILABILITY_LABELS,  ENQUIRY_STATUS_LABELS,  ENQUIRY_TYPE_LABELS,} from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Flash } from "@/components/admin/flash";
import { Badge, Card } from "@/components/ui";
import { Button } from "@/components/ui";
import { requireStaff } from "src/lib/access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin dashboard",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type DashboardCounts = {
  totalProperties: number;
  publishedProperties: number;
  letProperties: number;
  draftProperties: number;
  newEnquiries: number;
  totalEnquiries: number;
  publishedArticles: number;
  draftArticles: number;
  activePackages: number;
};

type DashboardProperty = {
  id: string;
  title: string;
  reference: string;
  city: string;
  postcode: string;
  availability: "draft" | "published" | "let" | "withdrawn";
};

type DashboardEnquiry = {
  id: string;
  name: string;
  type: "landlord" | "tenant" | "viewing" | "general";
  status: "new" | "in_progress" | "responded" | "closed";
  createdAt: number;
};

type DashboardArticle = {
  id: string;
  title: string;
  category: string;
  status: "draft" | "published";
  authorName: string | null;
};

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const { user, can } = await requireStaff();

  if (
    !can("properties.read") ||
    !can("articles.read") ||
    !can("enquiries.read") ||
    !can("pricing.manage")
  ) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">
          Welcome, {user.name}
        </h1>

        <p>
          Choose an authorised section from the menu.
        </p>
      </section>
    );
  }

  const propertyColumns = `
    SELECT id, title, reference, city, postcode, availability
    FROM properties
  `;

  const [
    countsResult,
    enquiriesResult,
    articlesResult,
    propertiesResult,
    onHoldResult,
    letResult,
  ] = await env.DB.batch([
    env.DB.prepare(`
      SELECT
        (SELECT COUNT(*) FROM properties)
          AS totalProperties,

        (SELECT COUNT(*) FROM properties
          WHERE availability = 'published')
          AS publishedProperties,

        (SELECT COUNT(*) FROM properties
          WHERE availability = 'let')
          AS letProperties,

        (SELECT COUNT(*) FROM properties
          WHERE availability = 'draft')
          AS draftProperties,

        (SELECT COUNT(*) FROM enquiries
          WHERE status = 'new')
          AS newEnquiries,

        (SELECT COUNT(*) FROM enquiries)
          AS totalEnquiries,

        (SELECT COUNT(*) FROM articles
          WHERE status = 'published')
          AS publishedArticles,

        (SELECT COUNT(*) FROM articles
          WHERE status = 'draft')
          AS draftArticles,

        (SELECT COUNT(*) FROM packages
          WHERE is_active = 1)
          AS activePackages
    `),

    env.DB.prepare(`
      SELECT
        id,
        name,
        type,
        status,
        created_at AS createdAt
      FROM enquiries
      ORDER BY created_at DESC
      LIMIT 5
    `),

    env.DB.prepare(`
      SELECT
        a.id,
        a.title,
        a.category,
        a.status,
        u.name AS authorName
      FROM articles AS a
      LEFT JOIN users AS u ON u.id = a.author_id
      ORDER BY a.created_at DESC
      LIMIT 5
    `),

    env.DB.prepare(`
      ${propertyColumns}
      ORDER BY created_at DESC
      LIMIT 5
    `),

    env.DB.prepare(`
      ${propertyColumns}
      WHERE availability IN ('draft', 'withdrawn')
      ORDER BY updated_at DESC
      LIMIT 5
    `),

    env.DB.prepare(`
      ${propertyColumns}
      WHERE availability = 'let'
      ORDER BY updated_at DESC
      LIMIT 5
    `),
  ]);

  const counts = countsResult.results[0] as DashboardCounts;

  const {
    totalProperties,
    publishedProperties,
    letProperties,
    draftProperties,
    newEnquiries,
    totalEnquiries,
    publishedArticles,
    draftArticles,
    activePackages,
  } = counts;

  const recentEnquiries =
    enquiriesResult.results as DashboardEnquiry[];

  const recentArticles =
    articlesResult.results as DashboardArticle[];

  const recentProperties =
    propertiesResult.results as DashboardProperty[];

  const onHoldProperties =
    onHoldResult.results as DashboardProperty[];

  const letPropertiesList =
    letResult.results as DashboardProperty[];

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
      <div className="mt-10 grid w-full min-w-0 grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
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
          <Card
            key={section.title}
            className="w-full min-w-0 max-w-full p-4 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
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
                      className="flex w-full min-w-0 items-center justify-between gap-2 py-3 hover:bg-stone-soft/60"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{property.title}</p>
                        <p className="truncate text-xs text-muted">
                          {property.reference} · {property.city} {property.postcode}
                        </p>
                      </div>
                      <Badge
                        className="shrink-0 whitespace-nowrap"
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

      <div className="mt-10 grid w-full min-w-0 grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <Card className="w-full min-w-0 max-w-full p-4 sm:p-6">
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
                        {ENQUIRY_TYPE_LABELS[enquiry.type]} · {formatDate(new Date(enquiry.createdAt))}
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

        <Card className="w-full min-w-0 max-w-full p-4 sm:p-6">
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
                        {article.authorName ? ` · ${article.authorName}` : ""}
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
