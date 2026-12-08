import type { Metadata } from "next";
import { Container, Section, SectionHeading } from "@/components/ui";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "How Betaplanner uses cookies and similar technologies on this website.",
  alternates: { canonical: "/cookies" },
};

export default function CookiesPage() {
  return (
    <Section className="pb-16 pt-12 sm:pt-16">
      <Container>
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            eyebrow="Legal"
            title="Cookie policy"
            lede="Last updated: January 2026. This policy explains which cookies we use and how you can control them."
          />
          <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted">
            <section>
              <h2 className="font-serif text-xl font-medium text-ink">What are cookies?</h2>
              <p className="mt-3">
                Cookies are small text files placed on your device when you visit a website. They
                help the site work, remember your preferences and — with your consent — help us
                understand how the site is used.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">Cookies we use</h2>
              <ul className="mt-3 list-disc space-y-2 pl-6">
                <li>
                  <strong className="text-ink">Essential cookies</strong> — required for the site to
                  function. These remember your cookie consent choice and keep the site secure.
                  They cannot be switched off.
                </li>
                <li>
                  <strong className="text-ink">Analytics cookies (optional)</strong> — used only if
                  you accept them, to understand which pages are useful to visitors. We only enable
                  analytics where a provider is configured, and IP addresses are anonymised where
                  the provider supports it.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">Your choices</h2>
              <p className="mt-3">
                When you first visit this site you can accept or decline non-essential cookies
                using the banner. You can change your mind at any time by clearing your browser
                storage, which will show the banner again. Your browser settings also let you
                block or delete cookies.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">Third-party cookies</h2>
              <p className="mt-3">
                Some embedded content — such as map providers — may set their own cookies when
                you interact with them. We only embed reputable providers and load them lazily.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">More information</h2>
              <p className="mt-3">
                For details of how we handle personal data collected through cookies, please read
                our privacy notice. Questions? Email us and we&apos;ll be glad to help.
              </p>
            </section>
          </div>
        </div>
      </Container>
    </Section>
  );
}
