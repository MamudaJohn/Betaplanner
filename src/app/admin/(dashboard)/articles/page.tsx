import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, like } from "drizzle-orm";
import { db, articles } from "@/db/listings";
import { formatDate } from "@/lib/utils";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Flash } from "@/components/admin/flash";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { Badge, Button } from "@/components/ui";
import {
  deleteArticleAction,
  setArticleStatusAction,
} from "@/lib/actions/admin-articles";
import { EyeIcon, PencilIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { requirePermission } from "src/lib/access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Articles",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

export default async function AdminArticlesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  	await requirePermission("articles.read");
  const params = await searchParams;
  const status = first(params.status);
  const q = first(params.q).trim();

  const conditions = [];
  if (status === "draft" || status === "published") {
    conditions.push(eq(articles.status, status));
  }
  if (q) {
    conditions.push(like(articles.title, `%${q}%`));
  }

  const rows = await db.query.articles.findMany({
    where: conditions.length > 0 ? and(...conditions) : undefined,
    orderBy: [desc(articles.createdAt)],
    limit: 100,
    with: { author: true },
  });

  return (
    <>
      <Flash searchParams={params} />
      <AdminPageTitle
        title="Articles"
        description="Write and publish news, market updates and landlord guidance. Only published articles appear on the News page."
        actions={
          <Button href="/admin/articles/new" variant="primary" size="sm">
            <PlusIcon className="h-4 w-4" />
            New article
          </Button>
        }
      />

      <form
        method="get"
        action="/admin/articles"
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
            placeholder="Headline"
            className="mt-1 block w-64 rounded-md border border-line bg-white px-3 py-2 text-sm shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
          />
        </div>
        <div>
          <label htmlFor="af-status" className="block text-xs font-medium text-muted">
            Status
          </label>
          <select
            id="af-status"
            name="status"
            defaultValue={status}
            className="mt-1 block rounded-md border border-line bg-white px-3 py-2 text-sm shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
          >
            <option value="">All</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
        <button
          type="submit"
          className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink-soft"
        >
          Filter
        </button>
        <Link
          href="/admin/articles"
          className="rounded-md border border-line bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-stone-soft"
        >
          Clear
        </Link>
      </form>

      {rows.length === 0 ? (
        <div className="rounded-card border border-dashed border-line bg-card p-12 text-center">
          <p className="font-serif text-lg font-medium text-ink">No articles found</p>
          <p className="mt-1 text-sm text-muted">Write your first article to get started.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-card shadow-soft">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-stone-soft text-xs uppercase tracking-wider text-muted">
                <th scope="col" className="px-4 py-3 font-medium">
                  Article
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Category
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Published
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((article) => (
                <tr key={article.id} className="border-b border-line last:border-b-0">
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">{article.title}</p>
                    <p className="truncate text-xs text-muted">
                      /{article.slug}
                      {article.author?.name ? ` · ${article.author.name}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-muted">{article.category}</td>
                  <td className="px-4 py-3">
                    <Badge tone={article.status === "published" ? "success" : "stone"}>
                      {article.status === "published" ? "Published" : "Draft"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {article.publishedAt ? formatDate(article.publishedAt) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {article.status === "published" ? (
                        <form
                          action={setArticleStatusAction.bind(null, article.id, "draft")}
                        >
                          <button
                            type="submit"
                            className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
                          >
                            Unpublish
                          </button>
                        </form>
                      ) : (
                        <form
                          action={setArticleStatusAction.bind(null, article.id, "published")}
                        >
                          <button
                            type="submit"
                            className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                          >
                            Publish
                          </button>
                        </form>
                      )}
                      <Link
                        href={`/admin/articles/${article.id}/preview`}
                        className="inline-flex items-center gap-1 rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-stone-soft"
                      >
                        <EyeIcon className="h-3.5 w-3.5" />
                        Preview
                      </Link>
                      <Link
                        href={`/admin/articles/${article.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-stone-soft"
                      >
                        <PencilIcon className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                      <ConfirmSubmit
                        action={deleteArticleAction.bind(null, article.id)}
                        message={`Delete “${article.title}”? This cannot be undone.`}
                        className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                        Delete
                      </ConfirmSubmit>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
