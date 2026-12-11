"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/validation";
import { FormAlert, TextField } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { PasswordField } from "./password-fields";

type LoginAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;

export function LoginForm({ action }: { action: LoginAction }) {
  const [state, formAction] = useActionState(action, null);
  const issues = state && !state.ok ? state.issues : undefined;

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
      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        error={issues?.password}
      />
      <SubmitButton pendingText="Signing in…" size="lg" className="w-full">
        Sign in
      </SubmitButton>
    </form>
  );
}
