"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, settings } from "@/db/listings";
import { settingsSchema, zodIssues, type ActionState } from "@/lib/validation";
import { requirePermission } from "@/lib/access";
import { auditLog } from "@/lib/audit";
import { toKeyValueLines, toLines } from "@/lib/utils";

export async function updateSettingsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requirePermission(
    "settings.manage",
  );

  const parsed = settingsSchema.safeParse({
    agencyName: formData.get("agencyName"),
    tagline: formData.get("tagline"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    addressLine1: formData.get("addressLine1"),
    addressLine2: formData.get("addressLine2"),
    city: formData.get("city"),
    postcode: formData.get("postcode"),
    latitude: formData.get("latitude"),
    longitude: formData.get("longitude"),
    openingHours: toLines(formData.get("openingHours")),
    serviceAreas: toLines(formData.get("serviceAreas")),
    accreditations: toLines(formData.get("accreditations")),
    accentColor: formData.get("accentColor"),
    logoUrl: formData.get("logoUrl"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please check the highlighted fields.",
      issues: zodIssues(parsed.error),
    };
  }
  const data = parsed.data;

  await db
    .insert(settings)
    .values({
      id: 1,
      agencyName: data.agencyName,
      tagline: data.tagline,
      phone: data.phone,
      email: data.email,
      addressLine1: data.addressLine1,
      addressLine2: data.addressLine2,
      city: data.city,
      postcode: data.postcode.toUpperCase(),
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      openingHours: toKeyValueLines(formData.get("openingHours")),
      serviceAreas: data.serviceAreas,
      accreditations: data.accreditations,
      accentColor: data.accentColor,
      logoUrl: data.logoUrl || null,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: settings.id,
      set: {
        agencyName: data.agencyName,
        tagline: data.tagline,
        phone: data.phone,
        email: data.email,
        addressLine1: data.addressLine1,
        addressLine2: data.addressLine2,
        city: data.city,
        postcode: data.postcode.toUpperCase(),
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        openingHours: toKeyValueLines(formData.get("openingHours")),
        serviceAreas: data.serviceAreas,
        accreditations: data.accreditations,
        accentColor: data.accentColor,
        logoUrl: data.logoUrl || null,
        updatedAt: new Date(),
      },
    });

  await auditLog(user, "settings.update", "settings", "1", {
    agencyName: data.agencyName,
    email: data.email,
  });

  revalidatePath("/admin/settings");
  revalidatePath("/");
  revalidatePath("/contact");
  revalidatePath("/landlords");
  return {
    ok: true,
    message: "Settings saved.",
    redirect: `/admin/settings?msg=${encodeURIComponent("Settings saved.")}`,
  };
}
