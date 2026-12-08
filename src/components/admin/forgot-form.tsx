"use client";

import { useActionState, useState } from "react";
import type { ActionState } from "@/lib/validation";
import { FormAlert, TextField } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { CheckCircleIcon } from "@/components/icons";

type ForgotAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function ForgotForm({ action }: { action: ForgotAction }) {
  const [state, formAction] = useActionState(action, null);
  const [done, setDone] = useState(false);
  const issues = state && !state.ok ? state.issues : undefined;

  if (done || state?.ok) {
    return (
      <div className="flex flex-col items-center py-6 text-center" role="status">
        <CheckCircleIcon className="h-10 w-10 text-success" />
        <h2 className="mt-4 font-serif text-lg font-medium text-ink">Check your inbox</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {state?.ok && state.message
            ? state.message
            : "If an account exists for that email address, a reset link has been sent."}
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state && !state.ok ? <FormAlert>{state.error}</FormAlert> : null}
      <TextField
        label="Email address"
        name="email"
        type="email"
        autoComplete="username"
        required
        error={issues?.email}
      />
      <SubmitButton pendingText="Sending…" size="lg" className="w-full">
        Send reset link
      </SubmitButton>
    </form>
  );
}
