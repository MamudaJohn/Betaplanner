import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Flash } from "@/components/admin/flash";
import { Card } from "@/components/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { updateSettingsAction } from "@/lib/actions/admin-settings";
import { requirePermission } from "src/lib/access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Agency settings",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  // Server-side role check: settings are admin-only.
  await requirePermission("settings.manage");
  const params = await searchParams;
  const settings = await getSettings();

  return (
    <>
      <Flash searchParams={params} />
      <AdminPageTitle
        title="Agency settings"
        description="Contact details, opening hours, service areas and branding shown across the public site. Admin access only."
      />
      <Card>
        <SettingsForm action={updateSettingsAction} settings={settings} />
      </Card>
    </>
  );
}
