import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { SITE_URL } from "@/lib/constants";
import { Card, Container, Section } from "@/components/ui";
import { ContactForm } from "@/components/forms/contact-form";
import { submitContactEnquiry } from "@/lib/actions/public";
import { PageBanner } from "@/components/page-banner";
import { JsonLd } from "@/components/json-ld";
import { ClockIcon, MailIcon, MapPinIcon, PhoneIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Get in touch with Betaplanner — call, email or visit our London office. Enquiries from landlords and prospective tenants are welcome.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact Us | Betaplanner",
    description: "Call, email or visit Betaplanner in London.",
    url: "/contact",
  },
};

export default async function ContactPage() {
  const settings = await getSettings();

  const contactLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: settings.agencyName || "Betaplanner",
    url: `${SITE_URL}/contact`,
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

  return (
    <>
      <JsonLd data={contactLd} />

      <PageBanner
        eyebrow="Get in touch"
        title="We're here to help"
        lede="Whether you're a landlord with a property to let, a tenant searching for a quality home, or arranging an accompanied viewing — our team would love to hear from you."
        crumbs={[{ label: "Contact Us" }]}
      />

      <Section className="pb-16 pt-8 sm:pt-12">
        <Container>
          <div className="grid gap-8 lg:grid-cols-5">
            <div className="space-y-6 lg:col-span-2">
              <Card>
                <h2 className="font-serif text-xl font-medium text-ink">Office &amp; Contact</h2>
                <ul className="mt-5 space-y-4 text-sm">
                  <li className="flex gap-3">
                    <MapPinIcon className="mt-0.5 h-5 w-5 shrink-0 text-brass-deep" />
                    <span className="text-muted">
                      <span className="font-medium text-ink">London Office</span>
                      <br />
                      {settings.addressLine1}
                      {settings.addressLine2 ? `, ${settings.addressLine2}` : ""}
                      <br />
                      {settings.city} {settings.postcode}
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <PhoneIcon className="mt-0.5 h-5 w-5 shrink-0 text-brass-deep" />
                    <span className="text-muted">
                      <span className="font-medium text-ink">Telephone</span>
                      <br />
                      <a
                        href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                        className="hover:text-ink hover:underline"
                      >
                        {settings.phone}
                      </a>
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <MailIcon className="mt-0.5 h-5 w-5 shrink-0 text-brass-deep" />
                    <span className="text-muted">
                      <span className="font-medium text-ink">Email</span>
                      <br />
                      <a href={`mailto:${settings.email}`} className="hover:text-ink hover:underline">
                        {settings.email}
                      </a>
                    </span>
                  </li>
                </ul>
              </Card>

              <Card>
                <h2 className="flex items-center gap-2 font-serif text-xl font-medium text-ink">
                  <ClockIcon className="h-5 w-5 text-brass-deep" />
                  Opening hours
                </h2>
                {Object.keys(settings.openingHours).length > 0 ? (
                  <dl className="mt-5 space-y-2.5 text-sm">
                    {Object.entries(settings.openingHours).map(([day, hours]) => (
                      <div key={day} className="flex justify-between gap-4">
                        <dt className="text-muted">{day}</dt>
                        <dd className="font-medium text-ink">{hours}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="mt-5 text-sm text-muted">Opening hours to be confirmed.</p>
                )}
              </Card>

              <Card>
                <h2 className="font-serif text-xl font-medium text-ink">Service areas</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  We let and manage quality properties across London, specialising in:
                </p>
                {settings.serviceAreas.length > 0 ? (
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {settings.serviceAreas.map((area) => (
                      <li
                        key={area}
                        className="rounded-full border border-line bg-stone-soft px-3 py-1 text-xs font-medium text-muted"
                      >
                        {area}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {settings.latitude != null && settings.longitude != null ? (
                  <div className="mt-5 overflow-hidden rounded-md border border-line">
                    <iframe
                      title="Map showing the Betaplanner office location in London"
                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${settings.longitude - 0.02}%2C${settings.latitude - 0.01}%2C${settings.longitude + 0.02}%2C${settings.latitude + 0.01}&layer=mapnik&marker=${settings.latitude}%2C${settings.longitude}`}
                      loading="lazy"
                      className="h-56 w-full border-0"
                    />
                  </div>
                ) : null}
              </Card>
            </div>

            <div className="lg:col-span-3">
              <Card className="h-full">
                <h2 className="font-serif text-xl font-medium text-ink">Send us a message</h2>
                <p className="mt-1 text-sm text-muted">
                  Choose the enquiry type that fits best and we&apos;ll route your message directly to our lettings team.
                </p>
                <div className="mt-6">
                  <ContactForm action={submitContactEnquiry} />
                </div>
              </Card>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
