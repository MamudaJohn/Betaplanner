import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Card } from "@/components/ui";
import { PropertyForm } from "@/components/admin/property-form";
import { upsertPropertyAction } from "@/lib/actions/admin-properties";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New property",
  robots: { index: false, follow: false },
};

export default async function NewPropertyPage() {
  await requireUser();

  return (
    <>
      <AdminPageTitle
        title="New property"
        description="Add a listing. It stays hidden from the public site until you mark it as published."
      />
      <Card>
        <PropertyForm action={upsertPropertyAction.bind(null, null)} />
      </Card>
    </>
  );
}
