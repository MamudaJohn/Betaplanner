import type { ReactNode } from "react";
import { requireAdminOrigin } from "../../admin-gate";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireAdminOrigin();

  return children;
}