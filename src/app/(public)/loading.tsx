import { Container, Spinner } from "@/components/ui";

export default function Loading() {
  return (
    <Container className="flex min-h-[50vh] items-center justify-center py-24">
      <div className="flex flex-col items-center gap-4" role="status" aria-label="Loading">
        <Spinner className="h-8 w-8 text-brass-deep" />
        <p className="text-sm text-muted">Loading…</p>
      </div>
    </Container>
  );
}
