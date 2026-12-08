import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { articles, users } from "@/db/schema";
import { ArticleView } from "@/components/article-view";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

async function getArticle(slug: string) {
  const rows = await db.query.articles.findMany({
    where: and(eq(articles.slug, slug), eq(articles.status, "published")),
    with: { author: true },
    limit: 1,
  });
  return rows[0];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) return { title: "Article not found" };
  return {
    title: article.title,
    description: article.excerpt || article.body.slice(0, 160),
    alternates: { canonical: `/news/${article.slug}` },
    openGraph: {
      title: `${article.title} | Betaplanner`,
      description: article.excerpt || article.body.slice(0, 160),
      url: `/news/${article.slug}`,
      type: "article",
      publishedTime: article.publishedAt?.toISOString(),
      modifiedTime: article.updatedAt.toISOString(),
      section: article.category,
      images: article.featuredImage ? [{ url: article.featuredImage, alt: article.title }] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: { params: Params }) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();

  const related = await db.query.articles.findMany({
    where: and(
      eq(articles.status, "published"),
      eq(articles.category, article.category),
      ne(articles.id, article.id),
    ),
    orderBy: [desc(articles.publishedAt)],
    limit: 3,
  });

  return (
    <ArticleView
      article={article}
      authorName={article.author?.name ?? null}
      related={related.map((r) => ({
        slug: r.slug,
        title: r.title,
        category: r.category,
        publishedAt: r.publishedAt,
      }))}
    />
  );
}
