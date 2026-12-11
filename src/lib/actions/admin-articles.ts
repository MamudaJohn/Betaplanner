"use server";

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq, and } from "drizzle-orm";
import {  uploadAndSaveImage,  deleteImage,  isAllowedExternalImageUrl,} from "@/lib/storage";
import { db, articles } from "@/db/listings";
import {  articleSchema,  zodIssues,  type ActionState,} from "@/lib/validation";
import { requirePermission } from "@/lib/access";
import { auditLog } from "@/lib/audit";
import { slugify } from "@/lib/utils";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function upsertArticleAction(
  id: string | null,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requirePermission(
    "articles.read",
    "articles.write",
  );

  const parsed = articleSchema.safeParse({
    title: formData.get("title"),
    slug:
      formData.get("slug") ||
      slugify(String(formData.get("title") ?? "")),
    excerpt: formData.get("excerpt"),
    body: formData.get("body"),
    category: formData.get("category"),
    featuredImage: formData.get("featuredImage"),
    status: formData.get("status"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: "Please check the highlighted fields.",
      issues: zodIssues(parsed.error),
    };
  }

  const data = parsed.data;

  const existing = id
    ? await db.query.articles.findFirst({
        where: eq(articles.id, id),
      })
    : null;

  if (id !== null && !existing) {
    return {
      ok: false,
      error: "Article not found.",
    };
  }

  if (
    data.status !== "draft" ||
    (existing && existing.status !== "draft")
  ) {
    await requirePermission("articles.publish");
  }

  const [conflict] = await db
    .select({ id: articles.id })
    .from(articles)
    .where(eq(articles.slug, data.slug))
    .limit(1);

  if (conflict && conflict.id !== id) {
    return {
      ok: false,
      error: "That URL slug is already in use.",
      issues: {
        slug: "Choose a different slug.",
      },
    };
  }

  const file = formData.get("featuredImageFile");

  const hasFile =
    file instanceof File && file.size > 0;

  const cover = formData.has("featuredImage")
    ? data.featuredImage || null
    : existing?.featuredImage ?? null;

  if (
    !hasFile &&
    cover &&
    cover !== existing?.featuredImage &&
    !isAllowedExternalImageUrl(cover)
  ) {
    return {
      ok: false,
      error:
        "Upload a cover or enter an external HTTPS URL.",
    };
  }

  if (hasFile && file.size > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: "The cover exceeds 5 MiB.",
    };
  }

  async function save(featuredImage: string | null) {
    const now = new Date();

    const values = {
      ...data,
      featuredImage,
      authorId: existing?.authorId ?? user.id,
      updatedAt: now,
      publishedAt:
        existing?.publishedAt ??
        (data.status === "published" ? now : null),
    };

    const [row] = existing
      ? await db
          .update(articles)
          .set(values)
          .where(
            and(
              eq(articles.id, existing.id),
              eq(articles.updatedAt, existing.updatedAt),
            ),
          )
          .returning({ id: articles.id })
      : await db
          .insert(articles)
          .values(values)
          .returning({ id: articles.id });

    if (!row) {
      throw new Error("Article changed during save");
    }

    return {
      id: row.id,
      featuredImage,
    };
  }

  let saved: Awaited<ReturnType<typeof save>>;

  try {
    saved = hasFile
      ? await uploadAndSaveImage(
          "articles",
          Buffer.from(await file.arrayBuffer()),
          save,
        )
      : await save(cover);
  } catch (error) {
    console.error(
      "[article] Save failed",
      error instanceof Error ? error.name : "Unknown",
    );

    return {
      ok: false,
      error:
        "Save failed. Refresh the article and check the cover format before retrying.",
    };
  }

  if (
    existing?.featuredImage &&
    existing.featuredImage !== saved.featuredImage
  ) {
    try {
      await deleteImage(
        "articles",
        existing.featuredImage,
      );
    } catch (error) {
      console.error(
        "[media] Previous cover cleanup failed",
        error,
      );
    }
  }

  await auditLog(
    user,
    existing ? "article.update" : "article.create",
    "article",
    saved.id,
    {
      title: data.title,
      status: data.status,
    },
  );

  revalidatePath("/admin/articles");
  revalidatePath("/news");
  revalidatePath("/news/" + data.slug);

  if (existing && existing.slug !== data.slug) {
    revalidatePath("/news/" + existing.slug);
  }

  return {
    ok: true,
    message: "Article saved.",
    redirect: "/admin/articles?msg=Article+saved",
  };
}

export async function setArticleStatusAction(
  articleId: string,
  status: "draft" | "published",
): Promise<void> {
  const user = await requirePermission(
    "articles.read",
    "articles.publish",
  );
  const existing = await db.query.articles.findFirst({
    where: eq(articles.id, articleId),
  });
  if (!existing) redirect("/admin/articles");

  const publishedAt =
    status === "published" && !existing.publishedAt ? new Date() : existing.publishedAt;

  await db
    .update(articles)
    .set({ status, publishedAt, updatedAt: new Date() })
    .where(eq(articles.id, articleId));

  await auditLog(
    user,
    status === "published" ? "article.publish" : "article.unpublish",
    "article",
    articleId,
    {},
  );
  revalidatePath("/admin/articles");
  revalidatePath("/news");
  redirect(`/admin/articles?msg=${encodeURIComponent(`Article ${status === "published" ? "published" : "unpublished"}.`)}`);
}

export async function deleteArticleAction(articleId: string): Promise<void> {
  const user = await requirePermission(
    "articles.read",
    "articles.delete",
  );
  const existing = await db.query.articles.findFirst({
    where: eq(articles.id, articleId),
  });
  if (!existing) redirect("/admin/articles");

  await db.delete(articles).where(eq(articles.id, articleId));

  if (existing.featuredImage) {
    try {
      await deleteImage("articles", existing.featuredImage);
    } catch (error) {
      console.error(
        "[media] Failed to delete article image",
        error,
      );
    }
  }

  await auditLog(user, "article.delete", "article", articleId, { title: existing.title });
  redirect("/admin/articles?msg=Article+deleted");
}
