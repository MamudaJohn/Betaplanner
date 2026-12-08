import type { ReactNode } from "react";
async function AsyncBit() {
  await new Promise((r) => setTimeout(r, 30));
  return <footer>async footer</footer>;
}
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div>
      <main>{children}</main>
      <AsyncBit />
    </div>
  );
}
