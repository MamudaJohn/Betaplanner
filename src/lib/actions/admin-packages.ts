"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq, or } from "drizzle-orm";
import { db, packages } from "@/db/listings";
import { packageSchema, zodIssues, type ActionState } from "@/lib/validation";
import { requirePermission } from "@/lib/access";
import { auditLog } from "@/lib/audit";
import { slugify, toLines } from "@/lib/utils";
import { PACKAGE_FEATURES } from "@/lib/constants";

export async function upsertPackageAction(
  id: string | null,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requirePermission(
    "pricing.manage",
  );

  const comparisonMatrix: Record<string, boolean> = {};
  for (const feature of PACKAGE_FEATURES) {
    comparisonMatrix[feature] = formData.get(`matrix.${feature}`) === "on";
  }

  const parsed = packageSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") || slugify(String(formData.get("name") ?? "")),
    tagline: formData.get("tagline"),
    description: formData.get("description"),
    priceType: formData.get("priceType"),
    priceValue: formData.get("priceValue"),
    priceValueMax: formData.get("priceValueMax"),
    priceSuffix: formData.get("priceSuffix"),
    vatNote: formData.get("vatNote"),
    included: toLines(formData.get("included")),
    excluded: toLines(formData.get("excluded")),
    comparisonMatrix,
    isActive: formData.get("isActive"),
    sortOrder: formData.get("sortOrder"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please check the highlighted fields.",
      issues: zodIssues(parsed.error),
    };
  }
  const data = parsed.data;

  if (data.priceType !== "poa" && (data.priceValue === undefined || data.priceValue <= 0)) {
    return {
      ok: false,
      error: "Enter a price value, or choose “Price on application”.",
      issues: { priceValue: "Price value is required for this price type" },
    };
  }

  const conflicts = await db
    .select({ id: packages.id })
    .from(packages)
    .where(or(eq(packages.slug, data.slug)))
    .limit(2);
  if (conflicts.some((c) => c.id !== id)) {
    return {
      ok: false,
      error: "The URL slug is already used by another package.",
      issues: { slug: "Slug already in use" },
    };
  }

  const values = {
    ...data,
    priceValue: data.priceType === "poa" ? null : data.priceValue ?? null,
    priceValueMax:
      data.priceType === "poa" || data.priceValueMax == null ? null : data.priceValueMax,
    updatedAt: new Date(),
  };

  if (id) {
    const existing = await db.query.packages.findFirst({ where: eq(packages.id, id) });
    if (!existing) {
      return { ok: false, error: "Package not found." };
    }
    await db.update(packages).set(values).where(eq(packages.id, id));
    await auditLog(user, "package.update", "package", id, { name: data.name });
    revalidatePath("/admin/packages");
    revalidatePath("/landlords");
    revalidatePath("/");
    return {
      ok: true,
      message: "Package saved.",
      redirect: `/admin/packages?msg=${encodeURIComponent("Package saved.")}`,
    };
  }

  const [row] = await db.insert(packages).values(values).returning();
  await auditLog(user, "package.create", "package", row.id, { name: data.name });
  revalidatePath("/admin/packages");
  revalidatePath("/landlords");
  revalidatePath("/");
  return {
    ok: true,
    message: "Package created.",
    redirect: `/admin/packages?msg=${encodeURIComponent("Package created.")}`,
  };
}

export async function deletePackageAction(packageId: string): Promise<void> {
  const user = await requirePermission(
    "pricing.manage",
  );
  const existing = await db.query.packages.findFirst({
    where: eq(packages.id, packageId),
  });
  if (!existing) redirect("/admin/packages");

  await db.delete(packages).where(eq(packages.id, packageId));
  await auditLog(user, "package.delete", "package", packageId, { name: existing.name });
  redirect("/admin/packages?msg=Package+deleted");
}
