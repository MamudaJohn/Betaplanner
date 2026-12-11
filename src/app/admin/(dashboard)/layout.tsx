import type { ReactNode } from "react";
import { requireStaff } from "@/lib/access";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { logoutAction } from "@/lib/actions/auth";

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminDashboardLayout({ children }: { children: ReactNode }) {
  // Server-side authorisation: every admin page sits behind this layout.
  const { user, can, level } = await requireStaff();

  const allowed = [
    "/admin",

    can("properties.read") &&
      "/admin/properties",

    can("articles.read") &&
      "/admin/articles",

    can("enquiries.read") &&
      "/admin/enquiries",

    can("pricing.manage") &&
      "/admin/packages",

    can("settings.manage") &&
      "/admin/settings",

    can("audit.read") &&
      "/admin/audit",

    can("media.cleanup") &&
      "/admin/media",

    can("staff.manage") &&
      "/admin/staff",
  ].filter(
    (href): href is string =>
      typeof href === "string",
  );

  return (
    <div className="flex min-h-screen bg-stone-soft">
    <AdminSidebar
      allowed={allowed}
      user={{
        name: user.name,
        email: user.email,
        role: level,
      }}
      logoutAction={logoutAction}
    />
      <div className="min-w-0 flex-1 pt-14 lg:pt-0">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          {children}
        </div>
      </div>
    </div>
  );
}
