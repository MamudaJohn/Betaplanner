import type { Metadata } from "next";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Card } from "@/components/ui";
import { ArticleForm } from "@/components/admin/article-form";
import { upsertArticleAction } from "@/lib/actions/admin-articles";
import { requirePermission } from "src/lib/access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New article",
  robots: { index: false, follow: false },
};

export default async function NewArticlePage() {
  await requirePermission("articles.read", "articles.write");

  return (
    <>
      <AdminPageTitle
        title="New article"
        description="Drafts are hidden from the public News page until published."
      />
      <Card>
        <ArticleForm action={upsertArticleAction.bind(null, null)} />
      </Card>
    </>
  );
}
