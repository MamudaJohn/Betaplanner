import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, packages } from "@/db/listings";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Flash } from "@/components/admin/flash";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { Badge, Button, Card } from "@/components/ui";
import { PackagePrice, PackageVatNote } from "@/components/package-price";
import { deletePackageAction } from "@/lib/actions/admin-packages";
import { PencilIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { requirePermission } from "src/lib/access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Landlord packages",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminPackagesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requirePermission("pricing.manage");
  const params = await searchParams;
  const pkgs = await db.select().from(packages).orderBy(asc(packages.sortOrder));

  return (
    <>
      <Flash searchParams={params} />
      <AdminPageTitle
        title="Landlord packages"
        description="Edit the services, pricing and terms shown on the Landlords page. Pricing is shown publicly — keep it accurate and VAT-inclusive where stated."
        actions={
          <Button href="/admin/packages/new" variant="primary" size="sm">
            <PlusIcon className="h-4 w-4" />
            New package
          </Button>
        }
      />

      {pkgs.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">No packages yet.</p>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {pkgs.map((pkg) => (
            <Card key={pkg.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-medium text-ink">{pkg.name}</h2>
                  {pkg.tagline ? <p className="mt-1 text-sm text-muted">{pkg.tagline}</p> : null}
                </div>
                <Badge tone={pkg.isActive ? "success" : "stone"}>
                  {pkg.isActive ? "Active" : "Hidden"}
                </Badge>
              </div>
              <div className="mt-5 border-t border-line pt-5">
                <PackagePrice pkg={pkg} prefix="" />
                <PackageVatNote vatNote={pkg.vatNote} />
              </div>
              <p className="mt-4 line-clamp-3 text-sm text-muted">{pkg.description}</p>
              <div className="mt-5 grid grid-cols-2 gap-4 text-xs text-muted">
                <div>
                  <p className="font-medium text-ink">{pkg.included.length} included</p>
                  <p>{pkg.excluded.length} excluded</p>
                </div>
                <div>
                  <p className="font-medium text-ink">
                    {Object.values(pkg.comparisonMatrix).filter(Boolean).length} comparison rows
                  </p>
                  <p>Sort order {pkg.sortOrder}</p>
                </div>
              </div>
              <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
                <Button href={`/admin/packages/${pkg.id}`} variant="outline" size="sm">
                  <PencilIcon className="h-4 w-4" />
                  Edit
                </Button>
                <ConfirmSubmit
                  action={deletePackageAction.bind(null, pkg.id)}
                  message={`Delete the “${pkg.name}” package? It will no longer appear on the Landlords page.`}
                  className="inline-flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800 hover:bg-red-100"
                >
                  <TrashIcon className="h-4 w-4" />
                  Delete
                </ConfirmSubmit>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
