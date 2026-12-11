"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { Article } from "@/db/schema";
import type { ActionState } from "@/lib/validation";
import { ARTICLE_CATEGORIES } from "@/lib/constants";
import { FormAlert, SelectField, TextField, TextareaField } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { PhotoEditor } from "./photo-editor";
import { CharacterCount, FieldErrorLinks } from "@/components/form-feedback";

type ArticleAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function ArticleForm({
  action,
  article,
}: {
  action: ArticleAction;
  article?: Article;
}) {
  const router = useRouter();
  const [state, formAction] = useActionState(action, null);
  const issues = state && !state.ok ? state.issues : undefined;

  useEffect(() => {
    if (state?.ok && state.redirect) {
      router.push(state.redirect);
    }
  }, [state, router]);

  return (
    <form action={formAction} className="space-y-6" noValidate>
      {state && !state.ok && (
        <FormAlert>
          {state.error}
          <FieldErrorLinks issues={issues} />
        </FormAlert>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Headline"
          name="title"
          required
          defaultValue={article?.title ?? ""}
          error={issues?.title}
        />
        <TextField
          label="URL slug"
          name="slug"
          defaultValue={article?.slug ?? ""}
          hint="Leave blank to generate from the headline"
          error={issues?.slug}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          label="Category"
          name="category"
          required
          defaultValue={article?.category ?? ""}
          placeholder="Choose a category"
          options={ARTICLE_CATEGORIES.map((c) => ({ value: c, label: c }))}
          error={issues?.category}
        />
        <SelectField
          label="Status"
          name="status"
          required
          defaultValue={article?.status ?? "draft"}
          options={[
            { value: "draft", label: "Draft — not publicly visible" },
            { value: "published", label: "Published — visible on the site" },
          ]}
          error={issues?.status}
        />
      </div>

      <TextareaField
        label="Excerpt"
        name="excerpt"
        rows={2}
        defaultValue={article?.excerpt ?? ""}
        hint="Optional. Up to 300 characters. Shown on listing cards and in search results."
        error={issues?.excerpt}
      />
      <CharacterCount name="excerpt" max={300} />

      <TextareaField
        label="Article body"
        name="body"
        rows={16}
        required
        defaultValue={article?.body ?? ""}
        hint="Separate paragraphs with a blank line. Start a line with “## ” for a subheading, or “- ” for a bullet list."
        error={issues?.body}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Featured image URL"
          name="featuredImage"
          defaultValue={article?.featuredImage ?? ""}
          hint="Or upload a file below"
          error={issues?.featuredImage}
        />
        <div>
          <p className="mb-2 text-sm text-muted">
            Choose a JPEG, PNG or WebP image up to 5 MB.
          </p>
          <PhotoEditor name="featuredImageFile" limit={1} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <SubmitButton pendingText="Saving…" size="lg">
          {article ? "Save changes" : "Create article"}
        </SubmitButton>
        <Link
          href="/admin/articles"
          className="text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
