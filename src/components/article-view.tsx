import Link from "next/link";
import type { Article } from "@/db/schema";
import { SITE_URL } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { Badge, Container } from "./ui";
import { JsonLd } from "./json-ld";

type RelatedArticle = Pick<Article, "slug" | "title" | "category" | "publishedAt">;

function BodyBlocks({ body }: { body: string }) {
  const blocks = body
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="mt-6 space-y-5 text-base leading-relaxed text-muted">
      {blocks.map((block, i) => {
        if (block.startsWith("## ")) {
          return (
            <h2 key={i} className="font-serif text-2xl font-medium text-ink">
              {block.slice(3).trim()}
            </h2>
          );
        }
        if (block.startsWith("# ")) {
          return (
            <h2 key={i} className="font-serif text-2xl font-medium text-ink">
              {block.slice(2).trim()}
            </h2>
          );
        }
        const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.length > 1 && lines.every((l) => l.startsWith("- "))) {
          return (
            <ul key={i} className="list-disc space-y-2 pl-6">
              {lines.map((line, j) => (
                <li key={j}>{line.slice(2).trim()}</li>
              ))}
            </ul>
          );
        }
        return <p key={i}>{lines.join(" ")}</p>;
      })}
    </div>
  );
}

export function ArticleView({
  article,
  authorName,
  related = [],
}: {
  article: Article;
  authorName?: string | null;
  related?: RelatedArticle[];
}) {
  const articleLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedAt?.toISOString(),
    dateModified: article.updatedAt.toISOString(),
    author: authorName ? { "@type": "Person", name: authorName } : { "@type": "Organization", name: "Betaplanner" },
    publisher: { "@type": "Organization", name: "Betaplanner" },
    articleSection: article.category,
    ...(article.featuredImage
      ? { image: article.featuredImage.startsWith("http") ? article.featuredImage : `${SITE_URL}${article.featuredImage}` }
      : {}),
    mainEntityOfPage: `${SITE_URL}/news/${article.slug}`,
  };

  const breadcrumbLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "News", item: `${SITE_URL}/news` },
      { "@type": "ListItem", position: 3, name: article.title, item: `${SITE_URL}/news/${article.slug}` },
    ],
  };

  return (
    <>
      <JsonLd data={[articleLd, breadcrumbLd]} />
      <Container className="py-8 sm:py-12">
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-ink">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/news" className="hover:text-ink">
                News
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-ink">
              {article.title}
            </li>
          </ol>
        </nav>

        <article className="mx-auto mt-6 max-w-3xl">
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone="brass">{article.category}</Badge>
            {article.publishedAt ? (
              <time dateTime={article.publishedAt.toISOString()} className="text-sm text-muted">
                {formatDate(article.publishedAt)}
              </time>
            ) : null}
          </div>

          <h1 className="mt-4 font-serif text-3xl font-medium leading-tight text-ink sm:text-4xl">
            {article.title}
          </h1>
          {article.excerpt ? (
            <p className="mt-4 text-lg leading-relaxed text-muted">{article.excerpt}</p>
          ) : null}
          {authorName ? (
            <p className="mt-4 text-sm text-muted">By {authorName}</p>
          ) : null}

          {article.featuredImage ? (
            <div className="mt-8 overflow-hidden rounded-card border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={article.featuredImage}
                alt={article.title}
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
          ) : null}

          <BodyBlocks body={article.body} />
        </article>

        {related.length > 0 ? (
          <section aria-labelledby="related-articles" className="mx-auto mt-16 max-w-3xl">
            <h2 id="related-articles" className="font-serif text-2xl font-medium text-ink">
              Related articles
            </h2>
            <ul className="mt-5 space-y-3">
              {related.map((item) => (
                <li key={item.slug} className="rounded-card border border-line bg-card p-4 shadow-soft">
                  <Link href={`/news/${item.slug}`} className="group flex flex-col gap-1">
                    <span className="text-xs font-medium uppercase tracking-wider text-brass-deep">
                      {item.category}
                      {item.publishedAt ? ` · ${formatDate(item.publishedAt)}` : ""}
                    </span>
                    <span className="font-medium text-ink group-hover:text-brass-deep group-hover:underline group-hover:underline-offset-4">
                      {item.title}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </Container>
    </>
  );
}
