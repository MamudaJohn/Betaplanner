import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, properties, propertyImages } from "@/db/listings";
import { getSettings } from "@/lib/settings";
import { PropertyDetailView } from "@/components/property-detail-view";
import { Button } from "@/components/ui";
import type { PropertyWithImages } from "@/components/property-card";
import { requirePermission } from "src/lib/access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Property preview",
  robots: { index: false, follow: false },
};

type Params = Promise<{ id: string }>;

export default async function PropertyPreviewPage({ params }: { params: Params }) {
  await requirePermission("properties.read");
  const { id } = await params;

  const property = await db.query.properties.findFirst({
    where: eq(properties.id, id),
    with: {
      images: { orderBy: [asc(propertyImages.sortOrder), asc(propertyImages.createdAt)] },
    },
  });
  if (!property) notFound();

  const settings = await getSettings();

  return (
    <div className="-m-4 sm:-m-6 lg:-m-10">
      <div className="border-b border-line bg-card px-4 py-3 sm:px-6 lg:px-10">
        <Button href={`/admin/properties/${property.id}`} variant="outline" size="sm">
          Back to editing
        </Button>
      </div>
      <PropertyDetailView
        property={property as PropertyWithImages}
        similar={[]}
        settings={settings}
        preview
      />
    </div>
  );
}
