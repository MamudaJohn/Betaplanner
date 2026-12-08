import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { logoutAction } from "@/lib/actions/auth";

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminDashboardLayout({ children }: { children: ReactNode }) {
  // Server-side authorisation: every admin page sits behind this layout.
  const user = await requireUser();

  return (
    <div className="flex min-h-screen bg-stone-soft">
      <AdminSidebar user={user} logoutAction={logoutAction} />
      <div className="min-w-0 flex-1 pt-14 lg:pt-0">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          {children}
        </div>
      </div>
    </div>
  );
}
