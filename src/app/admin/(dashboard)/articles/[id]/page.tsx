import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, articles } from "@/db/listings";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Flash } from "@/components/admin/flash";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { Badge, Button, Card } from "@/components/ui";
import { ArticleForm } from "@/components/admin/article-form";
import {
  deleteArticleAction,
  upsertArticleAction,
} from "@/lib/actions/admin-articles";
import { EyeIcon, TrashIcon } from "@/components/icons";
import { requirePermission } from "src/lib/access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit article",
  robots: { index: false, follow: false },
};

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function EditArticlePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  await requirePermission("articles.read", "articles.write");
  const { id } = await params;
  const sp = await searchParams;

  const article = await db.query.articles.findFirst({ where: eq(articles.id, id) });
  if (!article) notFound();

  return (
    <>
      <Flash searchParams={sp} />
      <AdminPageTitle
        title={article.title}
        description={`/${article.slug}`}
        actions={
          <>
            <Button href={`/admin/articles/${article.id}/preview`} variant="outline" size="sm">
              <EyeIcon className="h-4 w-4" />
              Preview
            </Button>
            {article.status === "published" ? (
              <Button href={`/news/${article.slug}`} variant="ghost" size="sm">
                View on site
              </Button>
            ) : null}
            <ConfirmSubmit
              action={deleteArticleAction.bind(null, article.id)}
              message={`Delete “${article.title}”? This cannot be undone.`}
              className="inline-flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800 hover:bg-red-100"
            >
              <TrashIcon className="h-4 w-4" />
              Delete article
            </ConfirmSubmit>
          </>
        }
      />
      <Card>
        <div className="mb-6">
          <Badge tone={article.status === "published" ? "success" : "stone"}>
            {article.status === "published" ? "Published" : "Draft"}
          </Badge>
        </div>
        <ArticleForm action={upsertArticleAction.bind(null, article.id)} article={article} />
      </Card>
    </>
  );
}
