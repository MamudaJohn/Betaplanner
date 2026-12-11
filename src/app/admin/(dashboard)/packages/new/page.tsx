import type { Metadata } from "next";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Card } from "@/components/ui";
import { PackageForm } from "@/components/admin/package-form";
import { upsertPackageAction } from "@/lib/actions/admin-packages";
import { requirePermission } from "src/lib/access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New landlord package",
  robots: { index: false, follow: false },
};

export default async function NewPackagePage() {
  await requirePermission("pricing.manage");

  return (
    <>
      <AdminPageTitle
        title="New landlord package"
        description="Create a service package. Only active packages appear on the public Landlords page."
      />
      <Card>
        <PackageForm action={upsertPackageAction.bind(null, null)} />
      </Card>
    </>
  );
}
