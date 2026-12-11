"use client";

import { useActionState, useState } from "react";
import type { ActionState } from "@/lib/validation";
import type { Package } from "@/db/schema";
import { FormAlert, SelectField, TextField, TextareaField } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { CheckCircleIcon } from "@/components/icons";
import { CharacterCount, FieldErrorLinks } from "@/components/form-feedback";


type LandlordAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function LandlordEnquiryForm({
  action,
  packages,
  defaultService,
}: {
  action: LandlordAction;
  packages: Pick<Package, "slug" | "name">[];
  defaultService?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const [sent, setSent] = useState(false);
  const issues = state && !state.ok ? state.issues : undefined;

  if (sent || state?.ok) {
    return (
      <div className="flex flex-col items-center py-8 text-center" role="status">
        <CheckCircleIcon className="h-12 w-12 text-success" />
        <h3 className="mt-4 font-serif text-xl font-medium text-ink">
          Thank you — request received
        </h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
          Your landlord enquiry has been saved. A member of our lettings team will be in touch
          within one working day to discuss your property and prepare a formal quote.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state && !state.ok && (
        <FormAlert>
          {state.error}
          <FieldErrorLinks issues={issues} />
        </FormAlert>
      )}
      <input
        type="text"
        name="website"
        aria-hidden="true"
        tabIndex={-1}
        autoComplete="off"
        className="absolute left-[-9999px] opacity-0"
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Full name" name="name" autoComplete="name" required error={issues?.name} />
        <TextField
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          required
          error={issues?.email}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Phone number"
          name="phone"
          type="tel"
          autoComplete="tel"
          required
          error={issues?.phone}
        />
        <TextField
          label="Property postcode"
          name="postcode"
          hint="Enter a UK postcode, for example SW1A 1AA."
          placeholder="e.g. E2 8AA"
          autoComplete="postal-code"
          required
          error={issues?.postcode}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Number of properties"
          name="numberOfProperties"
          type="number"
          min={1}
          max={500}
          defaultValue={1}
          required
          error={issues?.numberOfProperties}
        />
        <SelectField
          label="Service you're interested in"
          name="desiredService"
          required
          defaultValue={defaultService ?? ""}
          error={issues?.desiredService}
          options={[
            ...packages.map((pkg) => ({ value: pkg.slug, label: pkg.name })),
            { value: "not-sure", label: "Not sure yet — advise me" },
          ]}
        />
      </div>
      <SelectField
        label="Preferred contact method"
        name="preferredContactMethod"
        required
        defaultValue="either"
        error={issues?.preferredContactMethod}
        options={[
          { value: "either", label: "Email or phone" },
          { value: "email", label: "Email" },
          { value: "phone", label: "Phone" },
        ]}
      />
      <TextareaField
        label="Anything we should know? (optional)"
        name="message"
        rows={4}
        hint="Optional. Up to 2,000 characters."
        error={issues?.message}
      />
      <CharacterCount name="message" max={2000} />
      <SubmitButton pendingText="Sending…">Request a quote</SubmitButton>
      <p className="text-xs leading-relaxed text-muted">
        We store enquiry details securely and retain them for 24 months, in line with our{" "}
        <a href="/privacy" className="underline underline-offset-2 hover:text-ink">
          privacy notice
        </a>
        . We&apos;ll only use your details to respond to this enquiry.
      </p>
    </form>
  );
}
