import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, articles } from "@/db/listings";
import { ArticleView } from "@/components/article-view";
import { Badge, Button } from "@/components/ui";
import { requirePermission } from "src/lib/access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Article preview",
  robots: { index: false, follow: false },
};

type Params = Promise<{ id: string }>;

export default async function ArticlePreviewPage({ params }: { params: Params }) {
  await requirePermission("articles.read");
  const { id } = await params;

  const article = await db.query.articles.findFirst({
    where: eq(articles.id, id),
    with: { author: true },
  });
  if (!article) notFound();

  return (
    <div className="-m-4 sm:-m-6 lg:-m-10">
      <div className="flex items-center justify-between gap-4 border-b border-line bg-card px-4 py-3 sm:px-6 lg:px-10">
        <Badge tone={article.status === "published" ? "success" : "brass"}>
          {article.status === "published" ? "Published" : "Draft preview"}
        </Badge>
        <Button href={`/admin/articles/${article.id}`} variant="outline" size="sm">
          Back to editing
        </Button>
      </div>
      <ArticleView article={article} authorName={article.author?.name ?? null} />
    </div>
  );
}
