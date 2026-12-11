"use server";

import { env } from "cloudflare:workers";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/access";
import { verifyPassword } from "@/lib/auth";
import { auditLog } from "@/lib/audit";

function staffMessage(message: string): never {
  redirect("/admin/staff?msg=" + encodeURIComponent(message));
}

export async function transferOwnership(form: FormData): Promise<void> {
  const { user, level } = await requireStaff();

  if (level !== "owner") {
    redirect("/admin?error=forbidden");
  }

  const successor = String(form.get("successor") ?? "");
  const password = String(form.get("currentPassword") ?? "");

  if (
    !successor ||
    successor === user.id ||
    form.get("confirmed") !== "yes"
  ) {
    staffMessage("Choose another staff member and confirm the transfer.");
  }

  const db = env.DB;

  const account = await db
    .prepare("SELECT password_hash FROM users WHERE id = ?")
    .bind(user.id)
    .first<{ password_hash: string }>();

  if (
    !account ||
    !password ||
    !(await verifyPassword(password, account.password_hash))
  ) {
    staffMessage("Your current password could not be confirmed.");
  }

  const sql = (query: string, ...args: (string | number)[]) =>
    db.prepare(query).bind(...args);

  try {
    await db.batch([
      // Recheck both accounts inside the batch. Migration 0009 makes
      // a failed check abort the transfer before either role changes.
      sql(
        `INSERT INTO staff_change_guard (authorized)
         SELECT EXISTS (
           SELECT 1
           FROM staff_access a
           JOIN users u ON u.id = a.user_id
           WHERE a.user_id = ?
             AND a.level = 'owner'
             AND a.enabled = 1
             AND u.role = 'admin'
             AND u.password_hash = ?
         ) AND EXISTS (
           SELECT 1
           FROM staff_access a
           JOIN users u ON u.id = a.user_id
           WHERE a.user_id = ?
             AND a.enabled = 1
             AND a.level IN (
               'admin', 'listing_staff', 'enquiries_staff', 'content_editor'
             )
         )`,
        user.id,
        account.password_hash,
        successor,
      ),

      sql(
        "UPDATE staff_access SET level = 'admin' WHERE user_id = ?",
        user.id,
      ),

      // permissionsFor() also checks the owner's underlying users.role.
      sql(
        "UPDATE users SET role = 'admin', updated_at = ? WHERE id = ?",
        Date.now(),
        successor,
      ),

      sql(
        "UPDATE staff_access SET level = 'owner' WHERE user_id = ?",
        successor,
      ),

      sql(
        "DELETE FROM sessions WHERE user_id IN (?, ?)",
        user.id,
        successor,
      ),

      sql(
        "DELETE FROM password_reset_tokens WHERE user_id IN (?, ?)",
        user.id,
        successor,
      ),

      db.prepare("DELETE FROM staff_change_guard"),
    ]);
  } catch {
    staffMessage(
      "Transfer could not be completed. Refresh the staff list and try again.",
    );
  }

  await auditLog(user, "staff.ownership_transferred", "user", successor, {
    previousOwnerId: user.id,
    newOwnerId: successor,
  });

  redirect("/admin/login");
}