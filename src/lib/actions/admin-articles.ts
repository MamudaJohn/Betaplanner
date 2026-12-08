"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq, or } from "drizzle-orm";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { articleSchema, zodIssues, type ActionState } from "@/lib/validation";
import { requireUser } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { slugify, sniffImageExtension } from "@/lib/utils";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function upsertArticleAction(
  id: string | null,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const parsed = articleSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug") || slugify(String(formData.get("title") ?? "")),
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

  // Optional featured image upload (a URL can be entered instead).
  let featuredImage = data.featuredImage || null;
  const file = formData.get("featuredImageFile");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_IMAGE_BYTES) {
      return { ok: false, error: "The featured image must be smaller than 5 MB." };
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    // Validate the actual bytes — the client-declared MIME type is not trusted.
    const ext = sniffImageExtension(buffer);
    if (!ext) {
      return { ok: false, error: "The featured image must be a real JPEG, PNG or WebP image." };
    }
    const dir = path.join(process.cwd(), "uploads", "articles");
    await fs.mkdir(dir, { recursive: true });
    const name = `article-${crypto.randomUUID()}.${ext}`;
    await fs.writeFile(path.join(dir, name), buffer);
    featuredImage = `/api/uploads/articles/${name}`;
  }

  const conflicts = await db
    .select({ id: articles.id })
    .from(articles)
    .where(or(eq(articles.slug, data.slug)))
    .limit(2);
  if (conflicts.some((c) => c.id !== id)) {
    return {
      ok: false,
      error: "The URL slug is already used by another article.",
      issues: { slug: "Slug already in use" },
    };
  }

  if (id) {
    const existing = await db.query.articles.findFirst({
      where: eq(articles.id, id),
    });
    if (!existing) {
      return { ok: false, error: "Article not found." };
    }
    await db
      .update(articles)
      .set({
        ...data,
        featuredImage,
        authorId: existing.authorId ?? user.id,
        publishedAt:
          data.status === "published"
            ? (existing.publishedAt ?? new Date())
            : existing.publishedAt,
        updatedAt: new Date(),
      })
      .where(eq(articles.id, id));
    await auditLog(user, "article.update", "article", id, {
      title: data.title,
      status: data.status,
    });
    revalidatePath("/admin/articles");
    revalidatePath("/news");
    return {
      ok: true,
      message: "Article saved.",
      redirect: `/admin/articles?msg=${encodeURIComponent("Article saved.")}`,
    };
  }

  const [row] = await db
    .insert(articles)
    .values({
      ...data,
      featuredImage,
      authorId: user.id,
      publishedAt: data.status === "published" ? new Date() : null,
      updatedAt: new Date(),
    })
    .returning();
  await auditLog(user, "article.create", "article", row.id, { title: data.title });
  revalidatePath("/admin/articles");
  revalidatePath("/news");
  return {
    ok: true,
    message: "Article created.",
    redirect: `/admin/articles?msg=${encodeURIComponent("Article created.")}`,
  };
}

export async function setArticleStatusAction(
  articleId: string,
  status: "draft" | "published",
): Promise<void> {
  const user = await requireUser();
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
  const user = await requireUser();
  const existing = await db.query.articles.findFirst({
    where: eq(articles.id, articleId),
  });
  if (!existing) redirect("/admin/articles");

  await db.delete(articles).where(eq(articles.id, articleId));

  if (existing.featuredImage?.startsWith("/api/uploads/")) {
    const name = existing.featuredImage.split("/").pop();
    if (name) {
      await fs
        .unlink(path.join(process.cwd(), "uploads", "articles", name))
        .catch(() => {});
    }
  }

  await auditLog(user, "article.delete", "article", articleId, { title: existing.title });
  redirect("/admin/articles?msg=Article+deleted");
}
