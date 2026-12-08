import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, ne, or, ilike } from "drizzle-orm";
import { db } from "@/db";
import { properties, propertyImages, users } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { SITE_URL } from "@/lib/constants";
import { Card } from "@/components/ui";
import { PropertyDetailView } from "@/components/property-detail-view";
import { ViewingEnquiryForm } from "@/components/forms/viewing-enquiry-form";
import { submitViewingEnquiry } from "@/lib/actions/public";
import type { PropertyWithImages } from "@/components/property-card";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

async function getProperty(slug: string) {
  const rows = await db.query.properties.findMany({
    where: eq(properties.slug, slug),
    with: { images: { orderBy: [asc(propertyImages.sortOrder), asc(propertyImages.createdAt)] } },
    limit: 1,
  });
  return rows[0] as PropertyWithImages | undefined;
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const property = await getProperty(slug);
  if (!property || property.availability !== "published") {
    return { title: "Property not found" };
  }
  const main = property.images.find((img) => img.isMain) ?? property.images[0];
  return {
    title: `${property.title} — ${property.city} ${property.postcode}`,
    description: property.description.slice(0, 160),
    alternates: { canonical: `/properties/${property.slug}` },
    openGraph: {
      title: `${property.title} | Betaplanner`,
      description: property.description.slice(0, 160),
      url: `/properties/${property.slug}`,
      type: "website",
      images: main ? [{ url: main.url, alt: main.altText || property.title }] : undefined,
    },
  };
}

export default async function PropertyPage({ params }: { params: Params }) {
  const { slug } = await params;
  const property = await getProperty(slug);

  // Only published listings are publicly visible.
  if (!property || property.availability !== "published") {
    notFound();
  }

  const settings = await getSettings();
  const outward = property.postcode.split(" ")[0];

  const similar = (await db.query.properties.findMany({
    where: and(
      eq(properties.availability, "published"),
      eq(properties.listingStatus, property.listingStatus),
      ne(properties.id, property.id),
      or(
        ilike(properties.postcode, `${outward}%`),
        eq(properties.city, property.city),
      )!,
    ),
    with: { images: { orderBy: [asc(propertyImages.sortOrder), asc(propertyImages.createdAt)] } },
    orderBy: [desc(properties.publishedAt)],
    limit: 3,
  })) as PropertyWithImages[];

  return (
    <PropertyDetailView
      property={property}
      similar={similar}
      settings={settings}
      viewingForm={
        <Card>
          <h2 className="font-serif text-xl font-medium text-ink">Arrange a viewing</h2>
          <p className="mt-1 text-sm text-muted">
            Tell us when suits you and we&apos;ll confirm within one working day.
          </p>
          <div className="mt-5">
            <ViewingEnquiryForm
              action={submitViewingEnquiry}
              propertyId={property.id}
              propertyReference={property.reference}
            />
          </div>
        </Card>
      }
    />
  );
}
