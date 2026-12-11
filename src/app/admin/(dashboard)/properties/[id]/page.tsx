import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, properties, propertyImages } from "@/db/listings";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Flash } from "@/components/admin/flash";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { Button, Card } from "@/components/ui";
import { PropertyForm } from "@/components/admin/property-form";
import { PropertyImageManager } from "@/components/admin/property-image-manager";
import {
  deletePropertyAction,
  upsertPropertyAction,
} from "@/lib/actions/admin-properties";
import {
  EyeIcon,
  TrashIcon,
} from "@/components/icons";
import { requirePermission } from "src/lib/access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit property",
  robots: { index: false, follow: false },
};

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function EditPropertyPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  await requirePermission("properties.read", "properties.write");
  const { id } = await params;
  const sp = await searchParams;

  const property = await db.query.properties.findFirst({
    where: eq(properties.id, id),
    with: {
      images: { orderBy: [asc(propertyImages.sortOrder), asc(propertyImages.createdAt)] },
    },
  });
  if (!property) notFound();

  return (
    <>
      <Flash searchParams={sp} />
      <AdminPageTitle
        title={property.title}
        description={`Reference ${property.reference} · ${property.city} ${property.postcode}`}
        actions={
          <>
            <Button
              href={`/admin/properties/${property.id}/preview`}
              variant="outline"
              size="sm"
            >
              <EyeIcon className="h-4 w-4" />
              Preview
            </Button>
            <Button href={`/properties/${property.slug}`} variant="ghost" size="sm">
              View on site
            </Button>
            <ConfirmSubmit
              action={deletePropertyAction.bind(null, property.id)}
              message={`Delete ${property.reference}? This removes the listing and its images.`}
              className="inline-flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800 hover:bg-red-100"
            >
              <TrashIcon className="h-4 w-4" />
              Delete property
            </ConfirmSubmit>
          </>
        }
      />

      <div className="grid gap-8 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <Card>
          <h2 className="mb-6 font-serif text-lg font-medium text-ink">Listing details</h2>
          <PropertyForm
            action={upsertPropertyAction.bind(null, property.id)}
            property={property}
          />
        </Card>

        <div>
          <PropertyImageManager
            propertyId={property.id}
            propertyTitle={property.title}
            images={property.images}
          />
        </div>
      </div>
    </>
  );
}
