import type { ReactNode } from "react";
import Link from "next/link";

export default function AdminAuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-soft px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-3" aria-label="Betaplanner — home">
            <span className="grid h-10 w-10 place-items-center rounded-md bg-ink font-serif text-lg font-semibold text-brass">
              B
            </span>
            <span className="flex flex-col leading-none text-left">
              <span className="font-serif text-xl font-semibold text-ink">Betaplanner</span>
              <span className="mt-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.32em] text-muted">
                Administration
              </span>
            </span>
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}
