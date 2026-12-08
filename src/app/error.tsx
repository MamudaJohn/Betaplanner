"use client";

import { useEffect } from "react";
import { Button, Container } from "@/components/ui";

export default function PageError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled application error", error);
  }, [error]);

  return (
    <Container className="flex flex-1 flex-col items-center justify-center py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brass-deep">
        Something went wrong
      </p>

      <h1 className="mt-4 max-w-xl font-serif text-4xl font-medium leading-tight">
        An unexpected error occurred
      </h1>

      <p className="mt-4 max-w-md text-muted">
        Please try again. If the problem persists, contact our team and we&apos;ll
        help you directly.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button variant="primary" size="lg" onClick={retry}>
          Try again
        </Button>
        <Button href="/contact" variant="outline" size="lg">
          Contact us
        </Button>
      </div>
    </Container>
  );
}