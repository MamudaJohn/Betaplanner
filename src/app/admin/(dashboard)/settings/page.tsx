import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/access";
import { getSettings } from "@/lib/settings";
import { updateSettingsAction } from "@/lib/actions/admin-settings";
import { AdminPageTitle } from "@/components/admin/admin-sidebar";
import { Flash } from "@/components/admin/flash";
import { SettingsForm } from "@/components/admin/settings-form";
import { Card } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Agency settings",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

type Settings = Awaited<ReturnType<typeof getSettings>>;

function CompanyDetails({ settings }: { settings: Settings }) {
  const hours = Object.entries(settings.openingHours ?? {})
    .map(([day, value]) => `${day}: ${value}`)
    .join("\n");

  const fields = [
    ["Agency name", settings.agencyName],
    ["Tagline", settings.tagline],
    ["Phone number", settings.phone],
    ["Email address", settings.email],
    ["Address line 1", settings.addressLine1],
    ["Address line 2", settings.addressLine2],
    ["Town / city", settings.city],
    ["Postcode", settings.postcode],
    ["Latitude", settings.latitude],
    ["Longitude", settings.longitude],
    ["Opening hours", hours],
    ["Service areas", (settings.serviceAreas ?? []).join("\n")],
    [
      "Accreditations & memberships",
      (settings.accreditations ?? []).join("\n"),
    ],
    ["Accent colour", settings.accentColor],
    ["Logo URL", settings.logoUrl],
  ] as const;

  return (
    <dl className="grid min-w-0 gap-5 sm:grid-cols-2">
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm font-medium text-ink">
            {label}
          </dt>

          <dd className="mt-1 whitespace-pre-line break-words">
            {value === null || value === undefined || value === ""
              ? "Not set"
              : value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { can } = await requireStaff();

  if (!can("settings.read")) {
    redirect("/admin?error=forbidden");
  }

  const settings = await getSettings();
  const canEdit = can("settings.manage");

  return (
    <>
      <Flash searchParams={await searchParams} />

      <AdminPageTitle
        title="Agency settings"
        description={
          canEdit
            ? "Manage the company details shown across the public site."
            : "Company details shown across the public site. Only the Owner can edit them."
        }
      />

      <Card>
        {canEdit ? (
          <SettingsForm
            action={updateSettingsAction}
            settings={settings}
          />
        ) : (
          <CompanyDetails settings={settings} />
        )}
      </Card>
    </>
  );
}