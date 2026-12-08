import type { ReactNode } from "react";
import { DummyClient } from "./dummy-client";
async function AsyncFooter() {
  await new Promise((r) => setTimeout(r, 30));
  return <footer>async footer</footer>;
}
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <DummyClient />
      <main id="main" className="flex-1">{children}</main>
      <AsyncFooter />
      <DummyClient />
    </>
  );
}
