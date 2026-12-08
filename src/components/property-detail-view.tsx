import Link from "next/link";
import type { ReactNode } from "react";
import type { AgencySettings, Property } from "@/db/schema";
import type { PropertyWithImages } from "./property-card";
import { AVAILABILITY_LABELS, SITE_URL } from "@/lib/constants";
import { formatPrice } from "@/lib/utils";
import { Badge, Container } from "./ui";
import { PropertyGallery } from "./property-gallery";
import { PropertyCard } from "./property-card";
import { PageBanner } from "./page-banner";
import { JsonLd } from "./json-ld";
import {
  BathIcon,
  BedIcon,
  CheckIcon,
  MapPinIcon,
  RulerIcon,
  SofaIcon,
} from "./icons";

type DetailProperty = PropertyWithImages;

export function PropertyDetailView({
  property,
  similar,
  settings,
  viewingForm,
  preview = false,
}: {
  property: DetailProperty;
  similar: PropertyWithImages[];
  settings: AgencySettings;
  viewingForm?: ReactNode;
  preview?: boolean;
}) {
  const descriptionParas = property.description
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const facts: { label: string; value: string }[] = [
    { label: "Property type", value: property.propertyType },
    { label: "Bedrooms", value: String(property.bedrooms) },
    { label: "Bathrooms", value: String(property.bathrooms) },
    { label: "Receptions", value: String(property.receptions) },
  ];
  if (property.epcRating) facts.push({ label: "EPC rating", value: property.epcRating.toUpperCase() });
  if (property.councilTaxBand)
    facts.push({ label: "Council tax band", value: property.councilTaxBand.toUpperCase() });
  if (property.floorAreaSqFt)
    facts.push({
      label: "Floor area",
      value: `${property.floorAreaSqFt.toLocaleString("en-GB")} sq ft`,
    });

  const listingLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: property.title,
    url: `${SITE_URL}/properties/${property.slug}`,
    description: property.description.slice(0, 300),
    ...(property.images[0] ? { image: property.images.map((img) => `${SITE_URL}${img.url}`) } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: property.addressLine1,
      addressLocality: property.city,
      postalCode: property.postcode,
      addressCountry: "GB",
    },
    price: property.price,
    priceCurrency: "GBP",
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price: property.price,
      priceCurrency: "GBP",
      unitCode: property.priceQualifier === "pw" ? "WEEK" : "MON",
    },
    numberOfBedrooms: property.bedrooms,
    numberOfBathrooms: property.bathrooms,
    ...(property.floorAreaSqFt
      ? {
          floorSize: {
            "@type": "QuantitativeValue",
            value: property.floorAreaSqFt,
            unitCode: "FTK",
          },
        }
      : {}),
  };

  return (
    <>
      <JsonLd data={listingLd} />

      <PageBanner
        eyebrow={`Ref. ${property.reference}`}
        title={property.title}
        lede={`${property.addressLine1}${property.addressLine2 ? `, ${property.addressLine2}` : ""}, ${property.city} ${property.postcode}`}
        crumbs={[
          { label: "Properties", href: "/properties" },
          { label: property.title },
        ]}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-serif text-3xl font-semibold text-white">
            {formatPrice(property.price, { qualifier: property.priceQualifier })}
          </span>
          <Badge tone={property.availability === "published" ? "brass" : "info"}>
            {property.availability === "published" ? "To let" : AVAILABILITY_LABELS[property.availability]}
          </Badge>
        </div>
      </PageBanner>

      <Container className="py-8 sm:py-12">
        {preview ? (
          <p className="mb-6 rounded-md border border-brass/40 bg-brass-soft px-4 py-3 text-sm text-brass-deep">
            Preview — this is how the listing will appear once published. Availability is
            currently set to <strong>{AVAILABILITY_LABELS[property.availability]}</strong>.
          </p>
        ) : null}

        <div className="grid gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div>
              <PropertyGallery images={property.images} />
            </div>

            {/* Quick Specs Bar */}
            <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-card border border-line bg-card p-4 shadow-soft text-center">
              <div>
                <p className="text-[0.65rem] font-semibold uppercase tracking-wider text-muted">Bedrooms</p>
                <p className="mt-1 font-serif text-lg font-medium text-ink flex items-center justify-center gap-1.5">
                  <BedIcon className="h-4 w-4 text-brass-deep" />
                  {property.bedrooms} bed
                </p>
              </div>
              <div>
                <p className="text-[0.65rem] font-semibold uppercase tracking-wider text-muted">Bathrooms</p>
                <p className="mt-1 font-serif text-lg font-medium text-ink flex items-center justify-center gap-1.5">
                  <BathIcon className="h-4 w-4 text-brass-deep" />
                  {property.bathrooms} bath
                </p>
              </div>
              <div>
                <p className="text-[0.65rem] font-semibold uppercase tracking-wider text-muted">Receptions</p>
                <p className="mt-1 font-serif text-lg font-medium text-ink flex items-center justify-center gap-1.5">
                  <SofaIcon className="h-4 w-4 text-brass-deep" />
                  {property.receptions} rec
                </p>
              </div>
              <div>
                <p className="text-[0.65rem] font-semibold uppercase tracking-wider text-muted">EPC Rating</p>
                <p className="mt-1 font-serif text-lg font-medium text-ink">
                  {property.epcRating ? `Band ${property.epcRating.toUpperCase()}` : "Pending"}
                </p>
              </div>
            </div>

            <section aria-labelledby="about-this-property" className="mt-10">
              <h2
                id="about-this-property"
                className="font-serif text-2xl font-medium text-ink"
              >
                About this property
              </h2>
              <div className="mt-4 space-y-4 text-base leading-relaxed text-muted">
                {descriptionParas.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </section>

            {property.keyFeatures.length > 0 ? (
              <section aria-labelledby="key-features" className="mt-10 border-t border-line pt-8">
                <h2 id="key-features" className="font-serif text-2xl font-medium text-ink">
                  Key features
                </h2>
                <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                  {property.keyFeatures.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm text-ink">
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brass-deep" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section
              aria-labelledby="tenancy-info"
              className="mt-10 rounded-card border border-line bg-stone-soft p-6"
            >
              <h2 id="tenancy-info" className="font-serif text-xl font-medium text-ink">
                Tenancy &amp; permitted fees
              </h2>
              {property.tenancyInfo ? (
                <p className="mt-3 text-sm leading-relaxed text-muted">{property.tenancyInfo}</p>
              ) : null}
              {property.feesInfo ? (
                <p className="mt-3 text-sm leading-relaxed text-muted">{property.feesInfo}</p>
              ) : null}
              <p className="mt-4 text-xs leading-relaxed text-muted">
                Under the Tenant Fees Act 2019, tenants only pay permitted payments. A refundable
                tenancy deposit is capped at five weeks&apos; rent (six weeks if annual rent exceeds £50,000)
                and a holding deposit is capped at one week&apos;s rent.
              </p>
            </section>

            <section aria-labelledby="location" className="mt-10 border-t border-line pt-8">
              <h2 id="location" className="font-serif text-2xl font-medium text-ink">
                Location
              </h2>
              <p className="mt-3 text-sm text-muted">
                {property.addressLine1}, {property.city} {property.postcode} — shown at street
                level. The exact location is confirmed upon viewing.
              </p>
              {property.latitude != null && property.longitude != null ? (
                <div className="mt-4 overflow-hidden rounded-card border border-line shadow-soft">
                  <iframe
                    title={`Map showing the approximate location of ${property.title}`}
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${property.longitude - 0.012}%2C${property.latitude - 0.006}%2C${property.longitude + 0.012}%2C${property.latitude + 0.006}&layer=mapnik&marker=${property.latitude}%2C${property.longitude}`}
                    loading="lazy"
                    className="h-72 w-full border-0"
                  />
                </div>
              ) : null}
            </section>
          </div>

          <aside className="lg:col-span-1">
            <div className="lg:sticky lg:top-28 space-y-6">
              <div className="rounded-card border border-line bg-card p-6 shadow-soft">
                <p className="font-serif text-3xl font-semibold text-ink">
                  {formatPrice(property.price, {
                    qualifier: property.priceQualifier,
                  })}
                </p>
                <p className="mt-1 text-xs uppercase tracking-wider text-muted">Reference {property.reference}</p>

                <dl className="mt-5 space-y-2.5 border-t border-line pt-5">
                  {facts.map((fact) => (
                    <div key={fact.label} className="flex justify-between gap-4 text-sm">
                      <dt className="text-muted">{fact.label}</dt>
                      <dd className="font-medium text-ink">{fact.value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-6 space-y-2.5 border-t border-line pt-5 text-sm">
                  <p className="font-medium text-ink">Speak with our lettings team</p>
                  <p className="flex items-center gap-2 text-muted">
                    <span className="text-xs uppercase tracking-wider font-semibold text-brass-deep">Tel:</span>
                    <a
                      href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                      className="font-medium text-ink hover:text-brass-deep transition-colors"
                    >
                      {settings.phone}
                    </a>
                  </p>
                  <p className="flex items-center gap-2 text-muted">
                    <span className="text-xs uppercase tracking-wider font-semibold text-brass-deep">Email:</span>
                    <a
                      href={`mailto:${settings.email}`}
                      className="text-muted hover:text-ink hover:underline"
                    >
                      {settings.email}
                    </a>
                  </p>
                </div>
              </div>

              {viewingForm ? <div>{viewingForm}</div> : null}
            </div>
          </aside>
        </div>

        {similar.length > 0 ? (
          <section aria-labelledby="similar-properties" className="mt-16 border-t border-line pt-12">
            <h2 id="similar-properties" className="font-serif text-2xl font-medium text-ink">
              Similar properties to rent
            </h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((item) => (
                <PropertyCard key={item.id} property={item} />
              ))}
            </div>
          </section>
        ) : null}
      </Container>
    </>
  );
}
