export type StaffRole =
  | "owner"
  | "admin"
  | "listing_staff"
  | "enquiries_staff"
  | "content_editor";

export type StaffMember = {
  id: string;
  level: StaffRole;
  enabled: boolean;
};

function isSpecialist(level: StaffRole): boolean {
  return level === "listing_staff" ||
    level === "enquiries_staff" ||
    level === "content_editor";
}

export function canAssignRole(actor: StaffMember, level: StaffRole): boolean {
  if (!actor.enabled) return false;
  if (actor.level === "owner" && level === "admin") return true;
  return (actor.level === "owner" || actor.level === "admin") && isSpecialist(level);
}

export function canManageMember(actor: StaffMember, target: StaffMember): boolean {
  return actor.id !== target.id && canAssignRole(actor, target.level);
}

export function canChangeRole(
  actor: StaffMember,
  target: StaffMember,
  next: StaffRole,
): boolean {
  return canManageMember(actor, target) && canAssignRole(actor, next);
}

export function canEditCompany(actor: StaffMember): boolean {
  return actor.enabled && actor.level === "owner";
}

export function canTransferOwnership(actor: StaffMember, target: StaffMember): boolean {
  return actor.enabled && actor.level === "owner" && target.enabled &&
    canManageMember(actor, target);
}