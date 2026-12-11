"use client";

import { useActionState, useState } from "react";
import type { ActionState } from "@/lib/validation";
import { FormAlert, TextField, TextareaField } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { CheckCircleIcon } from "@/components/icons";
import { FieldErrorLinks } from "../form-feedback";

type ViewingAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function ViewingEnquiryForm({
  action,
  propertyId,
  propertyReference,
}: {
  action: ViewingAction;
  propertyId: string;
  propertyReference: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const [sent, setSent] = useState(false);
  const issues = state && !state.ok ? state.issues : undefined;

  if (sent || state?.ok) {
    return (
      <div className="flex flex-col items-center py-6 text-center" role="status">
        <CheckCircleIcon className="h-10 w-10 text-success" />
        <h3 className="mt-3 font-serif text-lg font-medium text-ink">Viewing request sent</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Thank you — we&apos;ll confirm your viewing of this property by email or phone within one
          working day.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state && !state.ok && (
          <FormAlert>
            {state.error}
            <FieldErrorLinks issues={issues} />
          </FormAlert>
        )}
      <input type="hidden" name="propertyId" value={propertyId} />
      <input type="hidden" name="propertyReference" value={propertyReference} />
      <input
        type="text"
        name="website"
        aria-hidden="true"
        tabIndex={-1}
        autoComplete="off"
        className="absolute left-[-9999px] opacity-0"
      />

      <TextField label="Full name" name="name" autoComplete="name" required error={issues?.name} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          required
          error={issues?.email}
        />
        <TextField
          label="Phone number"
          name="phone"
          type="tel"
          autoComplete="tel"
          required
          error={issues?.phone}
        />
      </div>
      <TextField
        label="Preferred viewing time (optional)"
        name="preferredDate"
        placeholder="e.g. Weekday evenings, or Saturday morning"
        error={issues?.preferredDate}
      />
      <TextareaField
        label="Message"
        name="message"
        hint="Write about your viewing enquiry."
        rows={3}
        placeholder="Anything we should know before the viewing?"
        required
        error={issues?.message}
      />
      <SubmitButton pendingText="Sending…" size="sm" className="w-full">
        Request a viewing
      </SubmitButton>
    </form>
  );
}
