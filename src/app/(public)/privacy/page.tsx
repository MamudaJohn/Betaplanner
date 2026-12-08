import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { Container, Section, SectionHeading } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Notice",
  description: "How Betaplanner collects, uses, stores and protects your personal data.",
  alternates: { canonical: "/privacy" },
  robots: { index: true, follow: true },
};

export default async function PrivacyPage() {
  const settings = await getSettings();
  const agency = settings.agencyName || "Betaplanner";

  return (
    <Section className="pb-16 pt-12 sm:pt-16">
      <Container>
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            eyebrow="Legal"
            title="Privacy notice"
            lede="Last updated: January 2026. This notice explains what personal data we collect, why we collect it, and the rights you have over it."
          />
          <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted">
            <section>
              <h2 className="font-serif text-xl font-medium text-ink">Who we are</h2>
              <p className="mt-3">
                {agency} is a London estate agency. Our office is at {settings.addressLine1},{" "}
                {settings.city} {settings.postcode}. You can reach our data protection contact at{" "}
                <a href={`mailto:${settings.email}`} className="text-ink underline underline-offset-2">
                  {settings.email}
                </a>
                . Our ICO registration number is: [to be confirmed by the agency].
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">
                What information we collect
              </h2>
              <p className="mt-3">Depending on how you interact with us, we may collect:</p>
              <ul className="mt-3 list-disc space-y-2 pl-6">
                <li>
                  <strong className="text-ink">Enquiry details</strong> — your name, email address,
                  phone number and message when you use our contact, landlord or viewing enquiry
                  forms.
                </li>
                <li>
                  <strong className="text-ink">Property details</strong> — postcodes and property
                  information you provide when requesting a landlord quote.
                </li>
                <li>
                  <strong className="text-ink">Technical data</strong> — IP address and browser
                  information, recorded for security and spam-prevention purposes.
                </li>
                <li>
                  <strong className="text-ink">Tenancy and client records</strong> — if you become a
                  landlord or tenant, we collect the information required for referencing, Right
                  to Rent checks, tenancy agreements and compliance — as set out in your service
                  agreement.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">
                How we use your information
              </h2>
              <p className="mt-3">We use personal data to:</p>
              <ul className="mt-3 list-disc space-y-2 pl-6">
                <li>respond to enquiries and arrange viewings;</li>
                <li>provide landlord, letting and property management services you have requested;</li>
                <li>carry out referencing and Right to Rent checks where legally required;</li>
                <li>meet our legal and regulatory obligations (e.g. Client Money Protection and anti-money-laundering checks);</li>
                <li>protect our website against spam and abuse;</li>
                <li>with your consent, send you marketing communications you have asked for.</li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">How long we keep data</h2>
              <p className="mt-3">
                Enquiry form submissions are retained for <strong className="text-ink">24 months</strong>{" "}
                from the date of your last interaction with us, after which they are deleted or
                anonymised. Client and tenancy records are retained for the period required by law
                (typically six years after the end of a tenancy, in line with limitation periods),
                or longer where a legal obligation requires it.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">Sharing your information</h2>
              <p className="mt-3">
                We never sell your data. We share it only with the parties needed to deliver our
                services — for example referencing agencies, tenancy deposit schemes, contractors,
                and portal providers such as Rightmove and Zoopla — or where the law requires or
                permits it.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">Your rights</h2>
              <p className="mt-3">
                Under UK GDPR you have the right to access, rectify, erase, restrict and port
                your personal data, and to object to certain processing. To exercise any of these
                rights, email us at{" "}
                <a href={`mailto:${settings.email}`} className="text-ink underline underline-offset-2">
                  {settings.email}
                </a>
                . You also have the right to complain to the Information Commissioner&apos;s Office
                (ico.org.uk).
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">Security</h2>
              <p className="mt-3">
                Enquiry data is stored in a secured database with access restricted to authorised
                staff. Administrative access requires authentication and is logged. Payment and
                tenancy deposit funds are held in accordance with our client money protection
                arrangements.
              </p>
            </section>
          </div>
        </div>
      </Container>
    </Section>
  );
}
