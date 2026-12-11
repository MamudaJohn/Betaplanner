import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, packages } from "@/db/listings";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Flash } from "@/components/admin/flash";
import { Card } from "@/components/ui";
import { PackageForm } from "@/components/admin/package-form";
import { upsertPackageAction } from "@/lib/actions/admin-packages";
import { requirePermission } from "src/lib/access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit landlord package",
  robots: { index: false, follow: false },
};

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function EditPackagePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  await requirePermission("pricing.manage");
  const { id } = await params;
  const sp = await searchParams;

  const pkg = await db.query.packages.findFirst({ where: eq(packages.id, id) });
  if (!pkg) notFound();

  return (
    <>
      <Flash searchParams={sp} />
      <AdminPageTitle
        title={pkg.name}
        description="Displayed pricing is indicative until confirmed with the agency — always state VAT clearly."
      />
      <Card>
        <PackageForm action={upsertPackageAction.bind(null, pkg.id)} pkg={pkg} />
      </Card>
    </>
  );
}
