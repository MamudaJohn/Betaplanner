import { env } from "cloudflare:workers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { requireAdminOrigin } from "@/admin-gate";

const defaults = {
  "properties.read": ["admin", "editor", "viewer", "listing_staff"],
  "properties.write": ["admin", "editor", "listing_staff"],
  "properties.publish": ["admin", "listing_staff"],
  "properties.delete": ["admin"],

  "articles.read": ["admin", "editor", "viewer", "content_editor"],
  "articles.write": ["admin", "editor", "content_editor"],
  "articles.publish": ["admin", "content_editor"],
  "articles.delete": ["admin"],

  "enquiries.read": ["admin", "enquiries_staff"],
  "enquiries.write": ["admin", "enquiries_staff"],

  "pricing.manage": ["admin"],
  "audit.read": ["admin"],

  "media.cleanup": [],
  "staff.manage": [],
  "settings.read": [],
  "settings.manage": [],
} satisfies Record<string, string[]>;

export type Permission = keyof typeof defaults;

type Row = {
  level: string;
  permission: string | null;
  allowed: number | null;
};

export async function permissionsFor(user: {
  id: string;
  role: string;
}) {
  const { results } = await env.DB.prepare(`
    SELECT
      a.level,
      p.permission,
      p.allowed
    FROM staff_access a
    LEFT JOIN staff_permissions p
      ON p.user_id = a.user_id
    WHERE a.user_id = ?
      AND a.enabled = 1
  `)
    .bind(user.id)
    .all<Row>();

  const level = results[0]?.level;

  const valid =
    [
      "admin",
      "editor",
      "viewer",
      "listing_staff",
      "enquiries_staff",
      "content_editor",
    ].includes(level) ||
    (level === "owner" && user.role === "admin");

  function can(permission: Permission): boolean {
    if (!valid || !Object.hasOwn(defaults, permission)) {
      return false;
    }

    if (level === "owner") return true;

    if (permission === "settings.read") return level === "admin";
    if (permission === "settings.manage") return false;

    if (level === "admin") return true;

    if (permission === "staff.manage" || permission === "media.cleanup") {
      return false;
    }

    const roles: readonly string[] = defaults[permission];
    const allowedByRole = roles.includes(level);
    const legacyRole = level === "editor" || level === "viewer";

    // Preserve legacy overrides during migration. For the new specialist
    // roles, an override can restrict access within the assigned job.
    if (!legacyRole && !allowedByRole) return false;

    const override = results.find(row => row.permission === permission);
    return override ? override.allowed === 1 : allowedByRole;
  }

  return { valid, can, level };
}

export async function requireStaff() {
  await requireAdminOrigin();

  const user = await requireUser();

  await requireAdminOrigin(user.email);

  const access = await permissionsFor(user);

  if (!access.valid) {
    redirect("/");
  }

  return {
    user,
    can: access.can,
    level: access.level,
  };
}

export async function requirePermission(
  ...permissions: [Permission, ...Permission[]]
) {
  const { user, can } = await requireStaff();

  if (
    !permissions.length ||
    !permissions.every(can)
  ) {
    redirect("/admin?error=forbidden");
  }

  return user;
}

export async function requirePhotoEdit(
  propertyId: string,
) {
  const { user, can } = await requireStaff();

  if (
    !can("properties.read") ||
    !can("properties.write")
  ) {
    redirect("/admin?error=forbidden");
  }

  const row = await env.DB.prepare(`
    SELECT availability
    FROM properties
    WHERE id = ?
  `)
    .bind(propertyId)
    .first<{ availability: string }>();

  if (
    !row ||
    (
      row.availability !== "draft" &&
      !can("properties.publish")
    )
  ) {
    redirect("/admin?error=forbidden");
  }

  return user;
}

export const editablePermissions = (
  Object.keys(defaults) as Permission[]
).filter(
  (key) => defaults[key].length > 0,
);