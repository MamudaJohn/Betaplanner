"use client";

import type { ReactNode } from "react";

/**
 * Wraps a destructive server action in a form. The server action is the form's
 * real action, so it works even without JavaScript (authorisation is enforced
 * server-side). When JavaScript is available, a confirmation dialog gates the
 * submission.
 */
export function ConfirmSubmit({
  action,
  message,
  children,
  className,
}: {
  action: (formData: FormData) => Promise<void>;
  message: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(message)) {
          event.preventDefault();
        }
      }}
    >
      <button type="submit" className={className}>
        {children}
      </button>
    </form>
  );
}
