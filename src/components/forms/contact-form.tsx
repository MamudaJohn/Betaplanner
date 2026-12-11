"use client";

import { useActionState, useState } from "react";
import type { ActionState } from "@/lib/validation";
import { FormAlert, SelectField, TextField, TextareaField } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { CheckCircleIcon } from "@/components/icons";
import { FieldErrorLinks } from "../form-feedback";

type ContactAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function ContactForm({ action }: { action: ContactAction }) {
  const [state, formAction] = useActionState(action, null);
  const [sent, setSent] = useState(false);
  const issues = state && !state.ok ? state.issues : undefined;

  if (sent || state?.ok) {
    return (
      <div className="flex flex-col items-center py-8 text-center" role="status">
        <CheckCircleIcon className="h-12 w-12 text-success" />
        <h3 className="mt-4 font-serif text-xl font-medium text-ink">Thank you — message received</h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
          Your enquiry has been saved{state?.ok && state.message ? ` ${state.message}` : ""} and a
          member of our team will respond within one working day.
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
      {/* Honeypot — hidden from users, filled by bots */}
      <input
        type="text"
        name="contact_check"
        aria-hidden="true"
        tabIndex={-1}
        autoComplete="off"
        className="absolute left-[-9999px] opacity-0"
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Full name"
          name="name"
          autoComplete="name"
          required
          error={issues?.name}
        />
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
          label="Phone number (Optional)"
          name="phone"
          type="tel"
          autoComplete="tel"
          error={issues?.phone}
        />
        <SelectField
          label="Enquiry type"
          name="category"
          required
          error={issues?.category}
          options={[
            { value: "general", label: "General enquiry" },
            { value: "landlord", label: "I'm a landlord" },
            { value: "tenant", label: "I'm looking for a home" },
            { value: "viewing", label: "Arranging a viewing" },
          ]}
        />
      </div>
      <TextField
        label="Property reference (optional)"
        name="propertyReference"
        hint="If your enquiry relates to a specific property, include its reference."
        error={issues?.propertyReference}
      />
      <TextareaField
        label="Your message"
        name="message"
        hint="Write at least 10 characters."
        rows={5}
        required
        error={issues?.message}
      />
      <SubmitButton pendingText="Sending…">Send enquiry</SubmitButton>
      <p className="text-xs leading-relaxed text-muted">
        We store enquiry details securely and retain them for 24 months, in line with our{" "}
        <a href="/privacy" className="underline underline-offset-2 hover:text-ink">
          privacy notice
        </a>
        .
      </p>
    </form>
  );
}
