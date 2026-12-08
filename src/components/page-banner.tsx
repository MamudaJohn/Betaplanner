import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "./ui";

export function PageBanner({
  eyebrow,
  title,
  lede,
  crumbs = [],
  image,
  children,
}: {
  eyebrow?: string;
  title: string;
  lede?: string;
  crumbs?: { label: string; href?: string }[];
  image?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-ink text-white">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-20"
        />
      ) : null}
      <div className="bg-cta-gradient absolute inset-0 opacity-90" />
      <Container className="relative py-14 sm:py-18 lg:py-20">
        {crumbs.length > 0 ? (
          <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-white/55">
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            {crumbs.map((crumb, i) => (
              <span key={i} className="flex items-center gap-1.5">
                <span className="text-brass/70 font-light" aria-hidden="true">
                  /
                </span>
                {crumb.href ? (
                  <Link href={crumb.href} className="hover:text-white transition-colors">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-white/85" aria-current="page">
                    {crumb.label}
                  </span>
                )}
              </span>
            ))}
          </nav>
        ) : null}

        <div className="max-w-3xl">
          {eyebrow ? (
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brass">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="mt-3 font-serif text-3xl font-medium leading-[1.15] text-white sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          {lede ? (
            <p className="mt-4 max-w-2xl text-base sm:text-lg leading-relaxed text-white/75">
              {lede}
            </p>
          ) : null}
          {children ? <div className="mt-6">{children}</div> : null}
        </div>
      </Container>
    </section>
  );
}
