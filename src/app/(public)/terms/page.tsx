import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { Container, Section, SectionHeading } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The terms governing your use of the Betaplanner website.",
  alternates: { canonical: "/terms" },
};

export default async function TermsPage() {
  const settings = await getSettings();
  const agency = settings.agencyName || "Betaplanner";

  return (
    <Section className="pb-16 pt-12 sm:pt-16">
      <Container>
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            eyebrow="Legal"
            title="Terms of use"
            lede="Last updated: January 2026. Please read these terms before using this website."
          />
          <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted">
            <section>
              <h2 className="font-serif text-xl font-medium text-ink">About this website</h2>
              <p className="mt-3">
                This website is operated by {agency} of {settings.addressLine1}, {settings.city}{" "}
                {settings.postcode}. It provides information about our services and the properties
                we are instructed to market. Property particulars are provided in good faith but
                do not constitute an offer or contract, and may change without notice.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">Using this site</h2>
              <p className="mt-3">
                You may view, download and print pages for your personal, non-commercial use. You
                must not misuse the site — for example by introducing malicious code, attempting
                unauthorised access, or submitting fraudulent enquiries. We may suspend or withdraw
                the site, or parts of it, without notice.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">
                Property information and fees
              </h2>
              <p className="mt-3">
                Rental listings state the asking rent and any applicable fees. Under the Tenant
                Fees Act 2019, tenants in England may only be charged permitted payments. Landlord
                fees are stated inclusive of VAT where indicated. Energy Performance Certificate
                (EPC) ratings are displayed where available, and properties must not be let below
                the legally required standard.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">No reliance</h2>
              <p className="mt-3">
                The content of this site is for general information only. It is not financial,
                legal or tax advice. You should take independent advice before acting on anything
                you read here. Nothing on this site creates an agency, tenancy or contractual
                relationship — those arise only from signed agreements.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">Liability</h2>
              <p className="mt-3">
                We take reasonable care over the content of this site, but we do not accept
                liability for loss or damage arising from your use of it, to the fullest extent
                permitted by law. Nothing in these terms affects your statutory rights.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-xl font-medium text-ink">Changes and contact</h2>
              <p className="mt-3">
                We may update these terms from time to time; the current version is always on this
                page. Questions about these terms can be sent to{" "}
                <a href={`mailto:${settings.email}`} className="text-ink underline underline-offset-2">
                  {settings.email}
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </Container>
    </Section>
  );
}
