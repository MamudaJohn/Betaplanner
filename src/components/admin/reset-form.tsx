"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/validation";
import { FormAlert, TextField } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { NewPasswordFields } from "./password-fields";

type ResetAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function ResetForm({ action, token }: { action: ResetAction; token: string }) {
  const [state, formAction] = useActionState(action, null);
  const issues = state && !state.ok ? state.issues : undefined;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state && !state.ok ? <FormAlert>{state.error}</FormAlert> : null}
      <input type="hidden" name="token" value={token} />
      <NewPasswordFields mode="reset" issues={issues} />
      <SubmitButton pendingText="Updating…" size="lg" className="w-full">
        Update password
      </SubmitButton>
    </form>
  );
}
