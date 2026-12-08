import Link from "next/link";
import { Container } from "@/components/ui";
import { Button } from "@/components/ui";

export default function NotFound() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brass-deep">
        404 — page not found
      </p>
      <h1 className="mt-4 max-w-xl font-serif text-4xl font-medium leading-tight text-ink">
        The page you&apos;re looking for has moved, or never existed
      </h1>
      <p className="mt-4 max-w-md text-muted">
        The property may have been let, or the link may be out of date. Let&apos;s get you
        back on track.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button href="/properties" variant="primary" size="lg">
          Browse properties
        </Button>
        <Button href="/" variant="outline" size="lg">
          Back to home
        </Button>
      </div>
      <p className="mt-8 text-sm text-muted">
        Looking for a landlord service?{" "}
        <Link href="/landlords" className="font-medium text-ink underline underline-offset-4">
          View our packages
        </Link>
        .
      </p>
    </Container>
  );
}
