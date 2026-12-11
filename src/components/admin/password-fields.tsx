"use client";

import { useId, useState } from "react";

type FieldProps = {
  label: string;
  name: string;
  autoComplete: "current-password" | "new-password";
  error?: string;
  hint?: string;
  minLength?: number;
  onValue?: (value: string) => void;
  onLeave?: () => void;
};

export function PasswordField({
  label,
  name,
  autoComplete,
  error,
  hint,
  minLength,
  onValue,
  onLeave,
}: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  const describedBy = [
    hint && `${id}-hint`,
    error && `${id}-error`,
  ].filter(Boolean).join(" ") || undefined;

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>

      <div className="mt-1 flex rounded-md border border-line bg-white focus-within:ring-2">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          required
          minLength={minLength}
          onInput={event => onValue?.(event.currentTarget.value)}
          onBlur={onLeave}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="min-w-0 flex-1 rounded-l-md bg-transparent px-3 py-2 text-base text-ink"
        />

        <button
          type="button"
          aria-controls={id}
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          onClick={() => setVisible(!visible)}
          className="shrink-0 rounded-r-md px-3 py-2 text-sm font-medium text-ink"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>

      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}

      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

type PairProps = {
  mode: "staff" | "reset";
  issues?: Record<string, string>;
};

export function NewPasswordFields({ mode, issues }: PairProps) {
  const staff = mode === "staff";
  const minimum = staff ? 15 : 8;
  const confirmName = staff ? "confirm" : "confirmPassword";

  const [value, setValue] = useState("");
  const [repeat, setRepeat] = useState("");
  const [checked, setChecked] = useState(false);

  const tooLong = staff && new TextEncoder().encode(value).length > 72;
  const mismatch = checked && repeat.length > 0 && repeat !== value;

  return (
    <>
      <PasswordField
        label={staff ? "New staff password" : "New password"}
        name="password"
        autoComplete="new-password"
        minLength={minimum}
        hint={
          staff
            ? "Use at least 15 characters and at most 72 UTF-8 bytes. Choose a password different from your own."
            : "Use at least 8 characters."
        }
        error={
          tooLong
            ? "Use a shorter password. Some characters take more than one byte."
            : issues?.password
        }
        onValue={setValue}
      />

      <p aria-live="polite" className="text-sm text-muted">
        {value && (
          value.length >= minimum
            ? "Minimum length met."
            : `${minimum - value.length} more to reach the minimum.`
        )}
      </p>

      <PasswordField
        label="Confirm new password"
        name={confirmName}
        autoComplete="new-password"
        hint="Enter the new password again."
        error={
          mismatch
            ? "Passwords do not match."
            : issues?.[confirmName]
        }
        onValue={setRepeat}
        onLeave={() => setChecked(true)}
      />

      <p aria-live="polite" className="text-sm text-muted">
        {repeat && repeat === value ? "Passwords match." : ""}
      </p>
    </>
  );
}