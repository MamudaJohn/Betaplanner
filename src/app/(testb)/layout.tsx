import type { ReactNode } from "react";
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div>
      <main>{children}</main>
      <footer>sync footer</footer>
    </div>
  );
}
