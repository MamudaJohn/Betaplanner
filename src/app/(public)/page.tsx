import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq, inArray, not } from "drizzle-orm";
import { db } from "@/db";
import { packages, properties, propertyImages } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { SITE_NAME, SITE_URL } from "@/lib/constants";
import { Button, Container, Section, SectionHeading } from "@/components/ui";
import { PropertySearchForm } from "@/components/property-search-form";
import { PropertyCard, type PropertyWithImages } from "@/components/property-card";
import { PackagePrice, PackageVatNote } from "@/components/package-price";
import { FaqAccordion, type FaqItem } from "@/components/faq-accordion";
import { Reveal } from "@/components/reveal";
import { JsonLd } from "@/components/json-ld";
import {  ArrowRightIcon,  DocIcon,  HomeIcon,  KeyIcon,  ShieldIcon,} from "@/components/icons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Premium Lettings & Property Management in London",
  description:
    "Betaplanner is a premium London lettings agency. Transparent landlord fees, professional marketing and proactive property management — with Tenant Find Only, Rent Collection and Full Management packages.",
  alternates: { canonical: "/" },
  openGraph: {
    title: `${SITE_NAME} — Premium Lettings & Property Management in London`,
    description:
      "Transparent landlord fees, professional marketing and proactive property management across London.",
    url: "/",
    siteName: SITE_NAME,
    locale: "en_GB",
    type: "website",
    images: [{ url: "/images/hero.jpg", width: 2000, height: 1125, alt: "London townhouses" }],
  },
};

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "How much does it cost to let my property?",
    answer:
      "It depends on the service you choose. Tenant Find Only is a one-off percentage of the annual rent, Rent Collection is a fixed monthly fee, and Full Management is a percentage of the rent collected. Indicative pricing is shown on our Landlords page — all fees are quoted plus VAT. Request a formal quote and we'll confirm the exact cost for your property.",
  },
  {
    question: "What's included in Tenant Find Only?",
    answer:
      "Marketing across the major portals, accompanied viewings, full applicant referencing, Right to Rent checks, tenancy agreement preparation and deposit registration. Rent collection and ongoing management are not included — you can add Rent Collection or move up to Full Management at any time.",
  },
  {
    question: "How is my tenant's deposit protected?",
    answer:
      "By law, a tenancy deposit must be registered with a government-approved tenancy deposit scheme within 30 days of receipt, and the prescribed information must be served to the tenant. We handle both as part of tenancy setup, and the deposit is held by the scheme — not by us.",
  },
  {
    question: "Can you charge my tenant fees?",
    answer:
      "Since the Tenant Fees Act 2019 came into force, most fees charged to tenants are banned in England. Tenants may only be asked for rent, a refundable tenancy deposit (capped at five weeks' rent), a refundable holding deposit (capped at one week's rent), and payments for utilities, communication services, council tax and early termination at the tenant's request.",
  },
  {
    question: "How quickly will my property let?",
    answer:
      "It depends on the location, price band and presentation. Well-priced, well-presented homes in London typically let within a few weeks. Rather than overpromise, we'll give you a realistic timescale at your valuation based on current applicant demand.",
  },
  {
    question: "I'm already with another agent — can I switch to Betaplanner?",
    answer:
      "Usually, yes. Check your current management agreement for its notice period and any termination fees, then speak to us. We'll coordinate the handover so there's no gap in rent collection or tenant communication.",
  },
];

const BENEFITS = [
  {
    icon: ShieldIcon,
    title: "Compliance, handled",
    body: "Every tenancy follows current UK letting law: Right to Rent checks, deposits protected within 30 days, prescribed information served, and EPC and gas safety certificates in place before anyone moves in.",
  },
  {
    icon: DocIcon,
    title: "Honest, published fees",
    body: "Landlord fees are published up front with VAT stated, and tenant-facing charges comply with the Tenant Fees Act 2019. What you see is what you pay — no hidden charges.",
  },
  {
    icon: HomeIcon,
    title: "Marketing that works",
    body: "Professional photography, accurate floorplans and listings across Rightmove, Zoopla and our own site — with accompanied viewings available seven days a week.",
  },
  {
    icon: KeyIcon,
    title: "Management that protects your investment",
    body: "Rent is chased before it becomes arrears, inspections are documented with photographs, and maintenance is coordinated through vetted contractors.",
  },
];

const STEPS = [
  {
    title: "Valuation & honest advice",
    body: "We visit your property, assess its rental potential and give you a clear appraisal — no pressure and no inflated promises.",
  },
  {
    title: "Marketing & viewings",
    body: "Photography, floorplans and portal listings go live quickly. We accompany every viewing and qualify each applicant before they apply.",
  },
  {
    title: "Referencing & tenancy setup",
    body: "Full referencing, Right to Rent checks, deposit registration and the tenancy agreement — completed end to end by our team.",
  },
  {
    title: "Ongoing management",
    body: "Rent collection, regular inspections, maintenance coordination and compliance renewals, with clear reporting to you every month.",
  },
];

async function getFeaturedProperties(): Promise<PropertyWithImages[]> {
  const imageOrder = [asc(propertyImages.sortOrder), asc(propertyImages.createdAt)] as const;
  const featured = await db.query.properties.findMany({
    where: and(eq(properties.availability, "published"), eq(properties.featured, true)),
    with: { images: { orderBy: [...imageOrder] } },
    orderBy: [desc(properties.publishedAt)],
    limit: 6,
  });
  if (featured.length >= 6) return featured as PropertyWithImages[];
  const ids = featured.map((p) => p.id);
  const fill = await db.query.properties.findMany({
    where: and(
      eq(properties.availability, "published"),
      ids.length > 0 ? not(inArray(properties.id, ids)) : undefined,
    ),
    with: { images: { orderBy: [...imageOrder] } },
    orderBy: [desc(properties.publishedAt)],
    limit: 6 - featured.length,
  });
  return [...featured, ...fill] as PropertyWithImages[];
}

export default async function HomePage() {
  const [featured, pkgs, settings] = await Promise.all([
    getFeaturedProperties(),
    
    db.select().from(packages).where(eq(packages.isActive, true)).orderBy(asc(packages.sortOrder)),

    getSettings(),
  ]);

  const organisationLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: settings.agencyName || SITE_NAME,
    url: SITE_URL,
    telephone: settings.phone,
    email: settings.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.addressLine1,
      addressLocality: settings.city,
      postalCode: settings.postcode,
      addressCountry: "GB",
    },
    areaServed: { "@type": "City", name: "London" },
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  return (
    <>
      <JsonLd data={[organisationLd, faqLd]} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-ink">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero.jpg"
          alt="Elegant Georgian townhouses on a London street"
          className="absolute inset-0 h-full w-full object-cover"
          fetchPriority="high"
        />
        <div className="bg-hero-gradient absolute inset-0" />
        <Container className="relative py-24 sm:py-32 lg:py-40">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brass">
              Lettings &amp; Property Management — across London
            </p>
            <h1 className="mt-4 font-serif text-4xl font-medium leading-[1.08] text-white sm:text-5xl lg:text-6xl">
              The premium way to let and manage property in London
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/80">
              Betaplanner gives landlords honest advice, meticulous marketing and management that
              protects your investment — and gives tenants a search experience worth
              remembering.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="/landlords#enquiry" variant="accent" size="lg">
                Get a Management Quote
              </Button>
            </div>
          </div>
        </Container>
      </section>

      {/* Search */}
      <Container className="relative z-10 -mt-14 sm:-mt-16">
        <Reveal>
          <PropertySearchForm />
        </Reveal>
      </Container>

      {/* Featured properties */}
      <Section>
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow="Featured homes"
              title="Rental homes we're proud to manage"
              lede="A selection of our current rental instructions across London. Every listing is verified by our lettings team before it goes live."
            />
            <Button href="/properties" variant="outline" className="shrink-0">
              View all properties
              <ArrowRightIcon className="h-4 w-4" />
            </Button>
          </div>
          {featured.length > 0 ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((property, i) => (
                <Reveal key={property.id} delay={i * 80}>
                  <PropertyCard property={property} className="h-full" />
                </Reveal>
              ))}
            </div>
          ) : (
            <p className="mt-10 rounded-card border border-dashed border-line bg-card p-8 text-center text-muted">
              New properties are being prepared — check back soon or{" "}
              <Link href="/contact" className="font-medium text-ink underline underline-offset-4">
                register your requirements
              </Link>
              .
            </p>
          )}
        </Container>
      </Section>

      {/* Landlord packages intro */}
      <Section className="bg-stone-soft" id="packages">
        <Container>
          <SectionHeading
            eyebrow="Landlord services"
            title="Three clear ways to work with us"
            lede="From finding the right tenant to managing every detail of your investment — choose the level of service that suits you, with published pricing and no hidden fees."
          />
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {pkgs.map((pkg, i) => (
              <Reveal key={pkg.id} delay={i * 80} className="h-full">
                <article className="flex h-full flex-col rounded-card border border-line bg-card p-7 shadow-soft">
                  <h3 className="font-serif text-xl font-medium text-ink">{pkg.name}</h3>
                  {pkg.tagline ? <p className="mt-1 text-sm text-muted">{pkg.tagline}</p> : null}
                  <div className="mt-5 border-t border-line pt-5">
                    <PackagePrice pkg={pkg} />
                    <PackageVatNote vatNote={pkg.vatNote} />
                  </div>
                  <ul className="mt-5 flex-1 space-y-2.5 text-sm text-muted">
                    {pkg.included.slice(0, 4).map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brass" />
                        {item}
                      </li>
                    ))}
                    {pkg.included.length > 4 ? (
                      <li className="text-xs text-muted/80">
                        + {pkg.included.length - 4} more included services
                      </li>
                    ) : null}
                  </ul>
                  <Button
                    href={`/landlords#${pkg.slug}`}
                    variant={i === 2 ? "primary" : "outline"}
                    className="mt-6 w-full"
                  >
                    See what&apos;s included
                  </Button>
                </article>
              </Reveal>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-muted">
            All landlord fees are plus VAT at the prevailing rate —{" "}
            <Link href="/landlords#enquiry" className="font-medium text-ink underline underline-offset-4">
              request a formal quote
            </Link>{" "}
            for your exact property. A full comparison is on our{" "}
            <Link href="/landlords#compare" className="font-medium text-ink underline underline-offset-4">
              Landlords page
            </Link>
            .
          </p>
        </Container>
      </Section>

      {/* Benefits */}
      <Section>
        <Container>
          <SectionHeading
            eyebrow="Why Betaplanner"
            title="Built for landlords who expect more"
            lede="We keep our promises factual and verifiable — here's exactly what working with us means in practice."
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map((benefit, i) => (
              <Reveal key={benefit.title} delay={i * 80} className="h-full">
                <div className="h-full rounded-card border border-line bg-card p-7 shadow-soft">
                  <span className="grid h-11 w-11 place-items-center rounded-md bg-brass-soft text-brass-deep">
                    <benefit.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-serif text-lg font-medium text-ink">{benefit.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{benefit.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* Process */}
      <Section className="bg-ink text-white">
        <Container>
          <SectionHeading
            eyebrow="How it works"
            title="From valuation to move-in, in four steps"
            lede="A straightforward, well-communicated process — you'll always know what's happening with your property."
            className="[&>h2]:text-white [&>p]:text-white/70 [&>p:first-of-type]:text-brass"
          />
          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <Reveal key={step.title} delay={i * 80}>
                <li className="relative border-t border-white/15 pt-6">
                  <span className="font-serif text-4xl font-medium text-brass">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-3 font-serif text-xl font-medium">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/70">{step.body}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </Container>
      </Section>

      {/* FAQ */}
      <Section className="bg-stone-soft">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
            <SectionHeading
              eyebrow="Frequently asked questions"
              title="Answers, before you even ask"
              lede="The questions landlords and tenants ask us most. If yours isn't here, our team is happy to help."
            />
            <Reveal>
              <FaqAccordion items={FAQ_ITEMS} />
            </Reveal>
          </div>
        </Container>
      </Section>

      {/* Final CTA */}
      <section className="bg-cta-gradient text-white">
        <Container className="py-20 text-center sm:py-24">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brass">
              Ready when you are
            </p>
            <h2 className="mx-auto mt-4 max-w-2xl font-serif text-3xl font-medium leading-tight sm:text-4xl">
              Let&apos;s find your next tenant — or your next home
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-white/75">
              Whether you&apos;re a landlord exploring your management options or a tenant searching for a quality home, we&apos;re here to help.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button href="/landlords#enquiry" variant="light" size="lg">
                Get a Management Quote
              </Button>
              <Button href="/properties" variant="outlineLight" size="lg">
                Browse properties
              </Button>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
