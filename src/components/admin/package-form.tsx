"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { Package } from "@/db/schema";
import type { ActionState } from "@/lib/validation";
import { PACKAGE_FEATURES } from "@/lib/constants";
import {  CheckboxField,  FormAlert,  SelectField,  TextField,  TextareaField,} from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { FieldErrorLinks } from "../form-feedback";

type PackageAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function PackageForm({
  action,
  pkg,
}: {
  action: PackageAction;
  pkg?: Package;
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
          label="Package name"
          name="name"
          required
          defaultValue={pkg?.name ?? ""}
          error={issues?.name}
        />
        <TextField
          label="URL slug"
          name="slug"
          defaultValue={pkg?.slug ?? ""}
          hint="Leave blank to generate from the name"
          error={issues?.slug}
        />
      </div>

      <TextField
        label="Tagline"
        name="tagline"
        defaultValue={pkg?.tagline ?? ""}
        error={issues?.tagline}
      />

      <TextareaField
        label="Description"
        name="description"
        rows={4}
        required
        defaultValue={pkg?.description ?? ""}
        error={issues?.description}
      />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField
          label="Price type"
          name="priceType"
          required
          defaultValue={pkg?.priceType ?? "percentage"}
          options={[
            { value: "percentage", label: "% of annual rent" },
            { value: "fixed_monthly", label: "Fixed fee per month" },
            { value: "fixed_once", label: "One-off fee" },
            { value: "poa", label: "Price on application" },
          ]}
          error={issues?.priceType}
        />
        <TextField
          label="Price value"
          name="priceValue"
          type="number"
          min={0}
          step="0.01"
          defaultValue={pkg?.priceValue ?? ""}
          hint="e.g. 8.5, 10 or 3"
          error={issues?.priceValue}
        />
        <TextField
          label="Price value (max)"
          name="priceValueMax"
          type="number"
          min={0}
          step="0.01"
          defaultValue={pkg?.priceValueMax ?? ""}
          hint="Optional — for a range, e.g. 10 for “8–10%”"
          error={issues?.priceValueMax}
        />
        <TextField
          label="Price suffix"
          name="priceSuffix"
          defaultValue={pkg?.priceSuffix ?? ""}
          hint='e.g. "% of annual rent" or "per month"'
          error={issues?.priceSuffix}
        />
        <TextField
          label="VAT note"
          name="vatNote"
          defaultValue={pkg?.vatNote ?? "Plus VAT at the prevailing rate"}
          error={issues?.vatNote}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextareaField
          label="Included services"
          name="included"
          rows={8}
          defaultValue={(pkg?.included ?? []).join("\n")}
          hint="One service per line — shown publicly on the Landlords page"
          error={issues?.included}
        />
        <TextareaField
          label="Excluded services"
          name="excluded"
          rows={8}
          defaultValue={(pkg?.excluded ?? []).join("\n")}
          hint="One service per line — shown publicly as “not included”"
          error={issues?.excluded}
        />
      </div>

      <fieldset className="rounded-card border border-line bg-card p-6">
        <legend className="px-1 text-sm font-medium text-ink">
          Comparison table features
        </legend>
        <p className="text-xs text-muted">
          Tick the features included in this package — they appear as rows in the public
          comparison table.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {PACKAGE_FEATURES.map((feature) => (
            <label
              key={feature}
              className="flex items-start gap-3 rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink hover:border-brass/50"
            >
              <input
                type="checkbox"
                name={`matrix.${feature}`}
                defaultChecked={Boolean(pkg?.comparisonMatrix[feature])}
                className="mt-0.5 h-4 w-4 rounded border-line text-brass-deep focus:ring-brass/40"
              />
              {feature}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <CheckboxField
          label="Active"
          name="isActive"
          defaultChecked={pkg?.isActive ?? true}
          hint="Only active packages are shown on the public site"
        />
        <TextField
          label="Sort order"
          name="sortOrder"
          type="number"
          min={0}
          max={100}
          required
          defaultValue={pkg?.sortOrder ?? 0}
          error={issues?.sortOrder}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <SubmitButton pendingText="Saving…" size="lg">
          {pkg ? "Save changes" : "Create package"}
        </SubmitButton>
        <Link
          href="/admin/packages"
          className="text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
