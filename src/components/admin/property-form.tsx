"use client";

import Link from "next/link";
import { PhotoEditor } from "./photo-editor";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { Property } from "@/db/schema";
import type { ActionState } from "@/lib/validation";
import { PROPERTY_TYPES } from "@/lib/constants";
import {  CheckboxField,  FormAlert,  SelectField,  TextField,  TextareaField,} from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { FieldErrorLinks } from "../form-feedback";

type PropertyAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

const AVAILABILITY_OPTIONS = [
  { value: "draft", label: "Draft — not publicly visible" },
  { value: "published", label: "Published — visible on the site" },
  { value: "let", label: "Let agreed — shown as let agreed" },
  { value: "withdrawn", label: "Withdrawn — not publicly visible" },
];

const EPC_OPTIONS = ["", "A", "B", "C", "D", "E", "F", "G"];

export function PropertyForm({
  action,
  property,
}: {
  action: PropertyAction;
  property?: Property;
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
      {/* Hidden listing status - always rent */}
      <input type="hidden" name="listingStatus" value="rent" />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Reference"
          name="reference"
          required
          defaultValue={property?.reference ?? ""}
          hint="Shown publicly, e.g. BP24001"
          error={issues?.reference}
        />
        <TextField
          label="URL slug"
          name="slug"
          defaultValue={property?.slug ?? ""}
          hint="Leave blank to generate from the title"
          error={issues?.slug}
        />
      </div>

      <TextField
        label="Listing title"
        name="title"
        required
        defaultValue={property?.title ?? ""}
        error={issues?.title}
      />

      <TextareaField
        label="Description"
        name="description"
        rows={7}
        required
        defaultValue={property?.description ?? ""}
        hint="Separate paragraphs with a blank line. Written in UK English."
        error={issues?.description}
      />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <SelectField
          label="Property type"
          name="propertyType"
          hint="Optional"
          required
          defaultValue={property?.propertyType ?? ""}
          placeholder="Choose a type"
          options={PROPERTY_TYPES.map((t) => ({ value: t, label: t }))}
          error={issues?.propertyType}
        />
        <TextField
          label="Bedrooms"
          name="bedrooms"
          type="number"
          min={0}
          max={20}
          required
          defaultValue={property?.bedrooms ?? 1}
          error={issues?.bedrooms}
        />
        <TextField
          label="Bathrooms"
          name="bathrooms"
          type="number"
          min={0}
          max={10}
          required
          defaultValue={property?.bathrooms ?? 1}
          error={issues?.bathrooms}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <TextField
          label="Receptions"
          name="receptions"
          type="number"
          min={0}
          max={10}
          required
          defaultValue={property?.receptions ?? 1}
          error={issues?.receptions}
        />
        <TextField
          label="Monthly rent (£)"
          name="price"
          type="number"
          min={0.01}
          step={0.01}
          required
          defaultValue={property?.price ?? ""}
          hint="Rent per calendar month"
          error={issues?.price}
        />
        <SelectField
          label="Price qualifier"
          name="priceQualifier"
          defaultValue={property?.priceQualifier ?? "pcm"}
          options={[
            { value: "pcm", label: "per calendar month (pcm)" },
            { value: "pw", label: "per week (pw)" },
          ]}
          error={issues?.priceQualifier}
        />
        <TextField
          label="Floor area (sq ft)"
          name="floorAreaSqFt"
          type="number"
          min={0}
          defaultValue={property?.floorAreaSqFt ?? ""}
          error={issues?.floorAreaSqFt}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Address line 1"
          name="addressLine1"
          required
          defaultValue={property?.addressLine1 ?? ""}
          error={issues?.addressLine1}
        />
        <TextField
          label="Address line 2"
          name="addressLine2"
          defaultValue={property?.addressLine2 ?? ""}
          error={issues?.addressLine2}
        />
        <TextField
          label="Town / city"
          name="city"
          required
          defaultValue={property?.city ?? "London"}
          error={issues?.city}
        />
        <TextField
          label="Postcode"
          name="postcode"
          required
          defaultValue={property?.postcode ?? ""}
          error={issues?.postcode}
        />
        <TextField
          label="Latitude"
          name="latitude"
          type="number"
          step="any"
          defaultValue={property?.latitude ?? ""}
          hint="Optional — enables the map on the listing"
          error={issues?.latitude}
        />
        <TextField
          label="Longitude"
          name="longitude"
          type="number"
          step="any"
          defaultValue={property?.longitude ?? ""}
          error={issues?.longitude}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <SelectField
          label="Availability"
          name="availability"
          required
          defaultValue={property?.availability ?? "draft"}
          options={AVAILABILITY_OPTIONS}
          error={issues?.availability}
        />
        <SelectField
          label="EPC rating"
          name="epcRating"
          defaultValue={property?.epcRating ?? ""}
          options={EPC_OPTIONS.map((v) => ({ value: v, label: v || "—" }))}
          error={issues?.epcRating}
        />
        <TextField
          label="Council tax band"
          name="councilTaxBand"
          defaultValue={property?.councilTaxBand ?? ""}
          error={issues?.councilTaxBand}
        />
      </div>

      <CheckboxField
        label="Featured on the home page"
        name="featured"
        defaultChecked={property?.featured ?? false}
        hint="Featured rental properties appear in the home page curated section"
      />

      <TextareaField
        label="Key features"
        name="keyFeatures"
        rows={6}
        defaultValue={(property?.keyFeatures ?? []).join("\n")}
        hint="One feature per line"
        error={issues?.keyFeatures}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextareaField
          label="Tenancy information"
          name="tenancyInfo"
          rows={4}
          defaultValue={property?.tenancyInfo ?? ""}
          hint="e.g. 12-month AST, deposit amount, bills included"
          error={issues?.tenancyInfo}
        />
        <TextareaField
          label="Permitted fees notice"
          name="feesInfo"
          rows={4}
          defaultValue={property?.feesInfo ?? ""}
          hint="Permitted tenant payments in compliance with the Tenant Fees Act 2019"
          error={issues?.feesInfo}
        />
      </div>

      {!property && (
        <div className="rounded-card border border-line bg-stone-soft/40 p-5 space-y-4">
          <div>
            <h3 className="font-serif text-base font-medium text-ink">Photographs &amp; Images (Optional)</h3>
            <p className="mt-0.5 text-xs text-muted">
              Upload photo files now, or paste image URLs. You can also upload, reorder and change main photos in the gallery anytime after saving.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <PhotoEditor name="initialImages" limit={10} />
            </div>

            <div>
              <label htmlFor="initialImageUrls" className="block text-xs font-semibold uppercase tracking-wider text-muted">
                Or Paste Image URLs
              </label>
              <textarea
                id="initialImageUrls"
                name="initialImageUrls"
                rows={3}
                placeholder="https://images.pexels.com/photos/..."
                className="mt-1.5 block w-full rounded-md border border-line bg-white px-3 py-2 text-xs text-ink placeholder:text-muted/60 shadow-sm focus:border-brass-deep focus:outline-none focus:ring-2 focus:ring-brass/25"
              />
              <p className="mt-1 text-[0.7rem] text-muted">One web image URL per line</p>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <SubmitButton pendingText="Saving…" size="lg">
          {property ? "Save changes" : "Create rental listing"}
        </SubmitButton>
        <Link
          href="/admin/properties"
          className="text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
