import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { Container, Section, SectionHeading } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Accessibility Statement",
  description: "Betaplanner&apos;s commitment to digital accessibility and how to tell us about any barriers you find.",
  alternates: { canonical: "/accessibility" },
};

export default async function AccessibilityPage() {
  const settings = await getSettings();

  return (
    <Section className="pb-16 pt-12 sm:pt-16">
      <Container>
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            eyebrow="Legal"
            title="Accessibility statement"
            lede="We want everyone to be able to use this website. Here&apos;s what we&apos;re doing about it, and how to tell us if something isn&apos;t working for you."
          />
          <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted">
            <section>
              <h2 className="font-serif text-xl font-medium text-ink">Our commitment</h2>
              <p className="mt-3">
                We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA.
                This means we work to ensure the site is perceivable, operable, understandable and
                robust — for people using screen readers, keyboard-only navigation, voice control
                or zoomed displays.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">What we&apos;ve built in</h2>
              <ul className="mt-3 list-disc space-y-2 pl-6">
                <li>Semantic HTML with headings, landmarks and labelled form fields;</li>
                <li>Full keyboard navigation with visible focus indicators;</li>
                <li>Sufficient colour contrast and text that resizes without loss of content;</li>
                <li>Descriptive alternative text for property photography;</li>
                <li>Respect for reduced-motion preferences — animations are disabled when your
                  system asks for that;</li>
                <li>Accessible gallery, accordion and menu controls with ARIA states.</li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">Known limitations</h2>
              <p className="mt-3">
                Some third-party embeds (for example map providers) are controlled by those
                providers and may not meet the same standard as the rest of the site. We load them
                lazily and only where they add value. If you hit a barrier we haven&apos;t listed, please
                tell us.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">Feedback and contact</h2>
              <p className="mt-3">
                If you find any accessibility barrier on this site, contact us at{" "}
                <a href={`mailto:${settings.email}`} className="text-ink underline underline-offset-2">
                  {settings.email}
                </a>{" "}
                or call {settings.phone}. We aim to acknowledge accessibility feedback within two
                working days and to resolve or provide a workaround as quickly as we can.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">Formal complaints</h2>
              <p className="mt-3">
                If you&apos;re not satisfied with our response, you can escalate your complaint to the
                Equality Advisory and Support Service (EASS), or to the Equality and Human Rights
                Commission (EHRC) if the issue relates to discrimination.
              </p>
            </section>
          </div>
        </div>
      </Container>
    </Section>
  );
}
