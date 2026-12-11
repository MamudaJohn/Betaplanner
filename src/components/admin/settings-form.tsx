"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { AgencySettings } from "@/db/schema";
import type { ActionState } from "@/lib/validation";
import { FormAlert, TextField, TextareaField } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { FieldErrorLinks } from "../form-feedback";

type SettingsAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function SettingsForm({
  action,
  settings,
}: {
  action: SettingsAction;
  settings: AgencySettings;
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
          label="Agency name"
          name="agencyName"
          required
          defaultValue={settings.agencyName}
          error={issues?.agencyName}
        />
        <TextField
          label="Tagline"
          name="tagline"
          defaultValue={settings.tagline}
          error={issues?.tagline}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Phone number"
          name="phone"
          required
          defaultValue={settings.phone}
          error={issues?.phone}
        />
        <TextField
          label="Email address"
          name="email"
          type="email"
          required
          defaultValue={settings.email}
          error={issues?.email}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Address line 1"
          name="addressLine1"
          required
          defaultValue={settings.addressLine1}
          error={issues?.addressLine1}
        />
        <TextField
          label="Address line 2"
          name="addressLine2"
          defaultValue={settings.addressLine2}
          error={issues?.addressLine2}
        />
        <TextField
          label="Town / city"
          name="city"
          required
          defaultValue={settings.city}
          error={issues?.city}
        />
        <TextField
          label="Postcode"
          name="postcode"
          required
          defaultValue={settings.postcode}
          error={issues?.postcode}
        />
        <TextField
          label="Latitude"
          name="latitude"
          type="number"
          step="any"
          defaultValue={settings.latitude ?? ""}
          error={issues?.latitude}
        />
        <TextField
          label="Longitude"
          name="longitude"
          type="number"
          step="any"
          defaultValue={settings.longitude ?? ""}
          error={issues?.longitude}
        />
      </div>

      <TextareaField
        label="Opening hours"
        name="openingHours"
        rows={5}
        defaultValue={Object.entries(settings.openingHours)
          .map(([day, hours]) => `${day}: ${hours}`)
          .join("\n")}
        hint='One per line, e.g. "Monday: 9:00 – 18:00"'
        error={issues?.openingHours}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextareaField
          label="Service areas"
          name="serviceAreas"
          rows={4}
          defaultValue={(settings.serviceAreas ?? []).join("\n")}
          hint="One area per line"
          error={issues?.serviceAreas}
        />
        <TextareaField
          label="Accreditations & memberships"
          name="accreditations"
          rows={4}
          defaultValue={(settings.accreditations ?? []).join("\n")}
          hint="One per line — only publish confirmed memberships"
          error={issues?.accreditations}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="accentColor" className="block text-sm font-medium text-ink">
            Accent colour
          </label>
          <input
            id="accentColor"
            name="accentColor"
            type="color"
            defaultValue={settings.accentColor || "#b08d57"}
            className="mt-1.5 h-10 w-full rounded-md border border-line bg-white p-1 shadow-sm"
          />
        </div>
        <TextField
          label="Logo URL"
          name="logoUrl"
          defaultValue={settings.logoUrl ?? ""}
          hint="Optional — the wordmark is used otherwise"
          error={issues?.logoUrl}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <SubmitButton pendingText="Saving…" size="lg">
          Save settings
        </SubmitButton>
      </div>
    </form>
  );
}
