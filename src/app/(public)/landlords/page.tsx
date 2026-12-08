import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { packages } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { PACKAGE_FEATURES, SITE_URL } from "@/lib/constants";
import { Button, Container, Section, SectionHeading } from "@/components/ui";
import { PackagePrice, PackageVatNote } from "@/components/package-price";
import { LandlordEnquiryForm } from "@/components/forms/landlord-enquiry-form";
import { submitLandlordEnquiry } from "@/lib/actions/public";
import { PageBanner } from "@/components/page-banner";
import { Reveal } from "@/components/reveal";
import { JsonLd } from "@/components/json-ld";
import { ArrowRightIcon, CheckIcon, ShieldIcon, XIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Landlord Services — Tenant Find Only, Rent Collection & Full Management",
  description:
    "Premium landlord services in London: Tenant Find Only (3 weeks of rent), Rent Collection (8–10%) and Full Property Management (10%). Published pricing, VAT stated, and honest advice.",
  alternates: { canonical: "/landlords" },
  openGraph: {
    title: "Landlord Services | Betaplanner",
    description:
      "Three clear landlord packages with published pricing: Tenant Find Only, Rent Collection and Full Management.",
    url: "/landlords",
  },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LandlordsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const serviceParam = typeof params.service === "string" ? params.service : undefined;

  const [pkgs, settings] = await Promise.all([
    db
      .select()
      .from(packages)
      .where(eq(packages.isActive, true))
      .orderBy(asc(packages.sortOrder)),
    getSettings(),
  ]);

  const serviceLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Betaplanner landlord services",
    itemListElement: pkgs.map((pkg, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: pkg.name,
      url: `${SITE_URL}/landlords#${pkg.slug}`,
    })),
  };

  return (
    <>
      <JsonLd data={serviceLd} />

      {/* Hero Banner */}
      <PageBanner
        eyebrow="For landlords"
        title="Landlord services, without the guesswork"
        lede="Three clear packages, published pricing and honest advice about what's included and what isn't. Tell us about your property and we'll prepare a formal quote within one working day."
        crumbs={[{ label: "Landlords" }]}
      >
        <div className="flex flex-wrap gap-3">
          <Button href="#enquiry" variant="accent" size="lg">
            Get a Management Quote
          </Button>
          <Button href="#compare" variant="outlineLight" size="lg">
            Compare packages
          </Button>
        </div>
      </PageBanner>

      {/* Compliance strip */}
      <section className="border-b border-line bg-card">
        <Container className="py-6">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-muted">
            <span className="inline-flex items-center gap-2 font-medium text-ink">
              <ShieldIcon className="h-4 w-4 text-brass-deep" />
              Client money protection
            </span>
            <span>Redress scheme member</span>
            <span>Tenant Fees Act 2019 compliant</span>
            <span>Right to Rent checks on every tenancy</span>
            <span>Deposits protected within 30 days</span>
          </div>
          <p className="mt-3 text-xs text-muted">
            Scheme memberships and accreditations:{" "}
            {settings.accreditations.length > 0
              ? settings.accreditations.join(" · ")
              : "to be confirmed by the agency"}
            . Details are editable in the admin dashboard.
          </p>
        </Container>
      </section>

      {/* Packages */}
      <Section id="packages">
        <Container>
          <SectionHeading
            eyebrow="Our services"
            title="Choose the level of service that suits you"
            lede="Every package includes a market appraisal and honest advice. Upgrade or change your service at any time — we'll explain the implications before you commit."
          />

          <div className="mt-12 space-y-16">
            {pkgs.map((pkg, index) => (
              <section
                key={pkg.id}
                id={pkg.slug}
                aria-labelledby={`${pkg.slug}-heading`}
                className="scroll-mt-28 grid gap-10 border-t border-line pt-12 first:border-t-0 first:pt-0 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
              >
                <Reveal>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass-deep">
                    Package {index + 1} of {pkgs.length}
                  </p>
                  <h2
                    id={`${pkg.slug}-heading`}
                    className="mt-3 font-serif text-3xl font-medium leading-tight text-ink"
                  >
                    {pkg.name}
                  </h2>
                  {pkg.tagline ? <p className="mt-2 text-muted">{pkg.tagline}</p> : null}
                  <div className="mt-6 rounded-card border border-line bg-stone-soft p-6">
                    <PackagePrice pkg={pkg} />
                    <PackageVatNote vatNote={pkg.vatNote} />
                  </div>
                  <p className="mt-6 text-sm leading-relaxed text-muted">{pkg.description}</p>
                  <Button
                    href={`/landlords?service=${pkg.slug}#enquiry`}
                    variant={index === pkgs.length - 1 ? "accent" : "primary"}
                    className="mt-6"
                  >
                    Enquire about {pkg.name}
                    <ArrowRightIcon className="h-4 w-4" />
                  </Button>
                  <p className="mt-3 text-xs text-muted">
                    Fees are plus VAT at the prevailing rate and are set out in full in your
                    service agreement before you commit to anything.
                  </p>
                </Reveal>

                <Reveal delay={100}>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div className="rounded-card border border-line bg-card p-6 shadow-soft">
                      <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink">
                        <CheckIcon className="h-4 w-4 text-success" />
                        Included
                      </h3>
                      <ul className="mt-4 space-y-2.5 text-sm text-muted">
                        {pkg.included.map((item) => (
                          <li key={item} className="flex items-start gap-2.5">
                            <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-card border border-line bg-card p-6 shadow-soft">
                      <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink">
                        <XIcon className="h-4 w-4 text-danger" />
                        Not included
                      </h3>
                      {pkg.excluded.length > 0 ? (
                        <ul className="mt-4 space-y-2.5 text-sm text-muted">
                          {pkg.excluded.map((item) => (
                            <li key={item} className="flex items-start gap-2.5">
                              <XIcon className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-4 text-sm text-muted">
                          Nothing excluded — this is our full-service management package.
                        </p>
                      )}
                    </div>
                  </div>
                  <p className="mt-4 text-xs leading-relaxed text-muted">
                    All landlord fees are subject to VAT at the prevailing rate (currently 20%)
                    unless stated otherwise. This summary is not a contract — your service
                    agreement sets out the full terms before you commit to anything.
                  </p>
                </Reveal>
              </section>
            ))}
          </div>
        </Container>
      </Section>

      {/* Comparison table */}
      <Section id="compare" className="scroll-mt-24 bg-stone-soft">
        <Container>
          <SectionHeading
            eyebrow="Compare packages"
            title="The differences, side by side"
            lede="A quick reference to help you choose. All packages can be tailored — talk to us about your specific property."
          />
          <Reveal>
            <div className="mt-10 overflow-x-auto rounded-card border border-line bg-card shadow-soft">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-stone-soft">
                    <th scope="col" className="px-6 py-4 font-medium text-muted">
                      What&apos;s included
                    </th>
                    {pkgs.map((pkg) => (
                      <th
                        key={pkg.id}
                        scope="col"
                        className="px-6 py-4 text-center font-serif text-base font-medium text-ink"
                      >
                        {pkg.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PACKAGE_FEATURES.map((feature) => (
                    <tr key={feature} className="border-b border-line last:border-b-0">
                      <th scope="row" className="px-6 py-3.5 font-normal text-muted">
                        {feature}
                      </th>
                      {pkgs.map((pkg) => {
                        const included = Boolean(pkg.comparisonMatrix[feature]);
                        return (
                          <td key={pkg.id} className="px-6 py-3.5 text-center">
                            {included ? (
                              <CheckIcon
                                className="mx-auto h-5 w-5 text-success"
                                aria-label={`Included in ${pkg.name}`}
                              />
                            ) : (
                              <XIcon
                                className="mx-auto h-5 w-5 text-muted/50"
                                aria-label={`Not included in ${pkg.name}`}
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr className="bg-stone-soft">
                    <th scope="row" className="px-6 py-4 font-medium text-ink">
                      Fee
                    </th>
                    {pkgs.map((pkg) => (
                      <td key={pkg.id} className="px-6 py-4 text-center">
                        <span className="font-medium text-ink">
                          <PackagePrice pkg={pkg} prefix="" />
                        </span>
                        <span className="mt-1 block text-xs text-muted">{pkg.vatNote}</span>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </Reveal>
          <p className="mt-4 text-xs text-muted">
            All fees are plus VAT at the prevailing rate unless stated otherwise. Final fees are
            set out in your service agreement before you commit to anything.
          </p>
        </Container>
      </Section>

      {/* Enquiry form */}
      <Section id="enquiry" className="scroll-mt-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div>
              <SectionHeading
                eyebrow="Request a quote"
                title="Tell us about your property"
                lede="A few details are all we need to prepare an accurate, no-obligation quote — usually within one working day."
              />
              <ul className="mt-8 space-y-3 text-sm text-muted">
                <li className="flex items-start gap-2.5">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brass-deep" />
                  No obligation — quotes are free and there&apos;s no pressure.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brass-deep" />
                  We&apos;ll confirm the exact fees for your property, including VAT.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brass-deep" />
                  Your details are stored securely and never shared with third parties.
                </li>
              </ul>
              <p className="mt-8 text-sm text-muted">
                Prefer to talk? Call us on{" "}
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                  className="font-medium text-ink underline underline-offset-4"
                >
                  {settings.phone}
                </a>{" "}
                {Object.keys(settings.openingHours).length > 0
                  ? `(${Object.entries(settings.openingHours)
                      .map(([day, hours]) => `${day} ${hours}`)
                      .join(", ")})`
                  : ""}
                .
              </p>
            </div>
            <Reveal delay={100}>
              <div className="rounded-card border border-line bg-card p-6 shadow-soft sm:p-8">
                <LandlordEnquiryForm
                  action={submitLandlordEnquiry}
                  packages={pkgs.map((p) => ({ slug: p.slug, name: p.name }))}
                  defaultService={serviceParam}
                />
              </div>
            </Reveal>
          </div>
        </Container>
      </Section>
    </>
  );
}
