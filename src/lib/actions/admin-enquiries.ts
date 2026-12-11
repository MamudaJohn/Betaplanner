"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, enquiries } from "@/db/listings";
import { enquiryStatusSchema } from "@/lib/validation";
import { requirePermission } from "@/lib/access";
import { auditLog } from "@/lib/audit";

export async function updateEnquiryStatusAction(
  enquiryId: string,
  formData: FormData,
): Promise<void> {
  const user = await requirePermission(
    "enquiries.read",
    "enquiries.write",
  );
  const parsed = enquiryStatusSchema.safeParse({ status: formData.get("status") });
  if (!parsed.success) {
    redirect(
      `/admin/enquiries/${enquiryId}?err=${encodeURIComponent("Choose a valid status.")}`,
    );
  }
  const existing = await db.query.enquiries.findFirst({
    where: eq(enquiries.id, enquiryId),
  });
  if (!existing) redirect("/admin/enquiries");

  await db
    .update(enquiries)
    .set({
      status: parsed.data.status,
      respondedAt:
        parsed.data.status === "responded" && !existing.respondedAt
          ? new Date()
          : existing.respondedAt,
      updatedAt: new Date(),
    })
    .where(eq(enquiries.id, enquiryId));

  await auditLog(user, "enquiry.status", "enquiry", enquiryId, {
    from: existing.status,
    to: parsed.data.status,
  });
  revalidatePath("/admin/enquiries");
  revalidatePath("/admin");
  redirect(`/admin/enquiries/${enquiryId}?msg=${encodeURIComponent("Enquiry updated.")}`);
}

export async function deleteEnquiryAction(enquiryId: string): Promise<void> {
  const user = await requirePermission(
    "enquiries.read",
    "enquiries.write",
  );
  const existing = await db.query.enquiries.findFirst({
    where: eq(enquiries.id, enquiryId),
  });
  if (!existing) redirect("/admin/enquiries");

  await db.delete(enquiries).where(eq(enquiries.id, enquiryId));
  await auditLog(user, "enquiry.delete", "enquiry", enquiryId, {
    email: existing.email,
    type: existing.type,
  });
  redirect("/admin/enquiries?msg=Enquiry+deleted");
}
