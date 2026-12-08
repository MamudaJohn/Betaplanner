import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { ARTICLE_CATEGORIES } from "@/lib/constants";
import { formatDate, cn } from "@/lib/utils";
import { Badge, Container, Section, SectionHeading } from "@/components/ui";
import { ArrowRightIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Property News & Market Updates",
  description:
    "News, market updates and landlord guidance from Betaplanner — covering the London property market, letting legislation and local area insight.",
  alternates: { canonical: "/news" },
};

const PAGE_SIZE = 6;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

export default async function NewsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const category = first(params.category);
  const page = Math.max(1, Number.parseInt(first(params.page), 10) || 1);

  const categories = await db
    .selectDistinct({ category: articles.category })
    .from(articles)
    .where(eq(articles.status, "published"))
    .orderBy(asc(articles.category));

  const where =
    category && (ARTICLE_CATEGORIES as readonly string[]).includes(category)
      ? eq(articles.category, category)
      : undefined;

  const [{ value: total }] = await db
    .select({ value: count() })
    .from(articles)
    .where(where);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const rows = await db.query.articles.findMany({
    where: and(eq(articles.status, "published"), where),
    orderBy: [desc(articles.publishedAt)],
    limit: PAGE_SIZE,
    offset: (currentPage - 1) * PAGE_SIZE,
  });

  const featured = currentPage === 1 && !category ? rows[0] : undefined;
  const rest = featured ? rows.slice(1) : rows;

  const queryString = (overrides: Record<string, string | number | undefined>) => {
    const usp = new URLSearchParams();
    if (category) usp.set("category", category);
    for (const [key, value] of Object.entries(overrides)) {
      if (value !== undefined && value !== "") usp.set(key, String(value));
    }
    const qs = usp.toString();
    return qs ? `/news?${qs}` : "/news";
  };

  return (
    <Section className="pb-16 pt-12 sm:pt-16">
      <Container>
        <SectionHeading
          eyebrow="News & insight"
          title="The Betaplanner journal"
          lede="Market updates, landlord guidance and local insight — written by the team that works across London every day."
        />

        {/* Category filters */}
        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <Link
            href="/news"
            aria-current={!category ? "true" : undefined}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              !category
                ? "border-ink bg-ink text-white"
                : "border-line bg-card text-muted hover:border-ink hover:text-ink",
            )}
          >
            All articles
          </Link>
          {categories.map((row) => (
            <Link
              key={row.category}
              href={`/news?category=${encodeURIComponent(row.category)}`}
              aria-current={category === row.category ? "true" : undefined}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                category === row.category
                  ? "border-ink bg-ink text-white"
                  : "border-line bg-card text-muted hover:border-ink hover:text-ink",
              )}
            >
              {row.category}
            </Link>
          ))}
        </div>

        <p className="mt-6 text-sm text-muted" aria-live="polite">
          {total === 0
            ? "No articles in this category yet"
            : `${total} article${total === 1 ? "" : "s"}${currentPage > 1 ? ` — page ${currentPage} of ${totalPages}` : ""}`}
        </p>

        {rows.length === 0 ? (
          <div className="mt-4 rounded-card border border-dashed border-line bg-card p-12 text-center">
            <p className="font-serif text-xl font-medium text-ink">Nothing published yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              We&apos;re writing our first articles — check back soon, or{" "}
              <Link href="/contact" className="font-medium text-ink underline underline-offset-4">
                get in touch
              </Link>
              .
            </p>
          </div>
        ) : (
          <>
            {featured ? (
              <article className="mt-6 grid gap-8 overflow-hidden rounded-card border border-line bg-card shadow-soft lg:grid-cols-2">
                {featured.featuredImage ? (
                  <Link
                    href={`/news/${featured.slug}`}
                    className="block aspect-[16/9] overflow-hidden bg-stone-soft lg:h-full"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={featured.featuredImage}
                      alt={featured.title}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                ) : null}
                <div className="flex flex-col p-7 lg:p-10">
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge tone="brass">{featured.category}</Badge>
                    <span className="text-xs uppercase tracking-widest text-brass-deep">
                      Featured
                    </span>
                    {featured.publishedAt ? (
                      <time
                        dateTime={featured.publishedAt.toISOString()}
                        className="text-sm text-muted"
                      >
                        {formatDate(featured.publishedAt)}
                      </time>
                    ) : null}
                  </div>
                  <h2 className="mt-4 font-serif text-2xl font-medium leading-snug text-ink lg:text-3xl">
                    <Link
                      href={`/news/${featured.slug}`}
                      className="hover:text-brass-deep hover:underline hover:underline-offset-4"
                    >
                      {featured.title}
                    </Link>
                  </h2>
                  {featured.excerpt ? (
                    <p className="mt-4 flex-1 text-base leading-relaxed text-muted">
                      {featured.excerpt}
                    </p>
                  ) : null}
                  <Link
                    href={`/news/${featured.slug}`}
                    className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-brass-deep"
                  >
                    Read article
                    <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            ) : null}

            {rest.length > 0 ? (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((article) => (
                  <article
                    key={article.id}
                    className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-card shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift"
                  >
                    {article.featuredImage ? (
                      <Link
                        href={`/news/${article.slug}`}
                        className="block aspect-[16/9] overflow-hidden bg-stone-soft"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={article.featuredImage}
                          alt={article.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      </Link>
                    ) : null}
                    <div className="flex flex-1 flex-col p-6">
                      <p className="text-xs font-semibold uppercase tracking-wider text-brass-deep">
                        {article.category}
                        {article.publishedAt ? ` · ${formatDate(article.publishedAt)}` : ""}
                      </p>
                      <h3 className="mt-2 font-serif text-lg font-medium leading-snug text-ink">
                        <Link
                          href={`/news/${article.slug}`}
                          className="hover:text-brass-deep hover:underline hover:underline-offset-4"
                        >
                          {article.title}
                        </Link>
                      </h3>
                      {article.excerpt ? (
                        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                          {article.excerpt}
                        </p>
                      ) : null}
                      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink">
                        Read article
                        <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}

            {totalPages > 1 ? (
              <nav
                aria-label="Pagination"
                className="mt-10 flex items-center justify-center gap-2"
              >
                {currentPage > 1 ? (
                  <Link
                    href={queryString({ page: currentPage - 1 })}
                    rel="prev"
                    className="inline-flex h-10 items-center rounded-md border border-line bg-card px-4 text-sm font-medium text-ink transition-colors hover:border-ink hover:bg-stone-soft"
                  >
                    Previous
                  </Link>
                ) : null}
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <Link
                    key={n}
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
          </>
        )}
      </Container>
    </Section>
  );
}
