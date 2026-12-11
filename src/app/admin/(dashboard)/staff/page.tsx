import { env } from "cloudflare:workers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { transferOwnership } from "@/lib/actions/transfer-ownership";
import { canAssignRole, type StaffRole } from "@/lib/staff-policy";
import { editablePermissions, requireStaff } from "@/lib/access";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { auditLog } from "@/lib/audit";

export const dynamic = "force-dynamic";

const path = "/admin/staff";

const choices: StaffRole[] = [
  "listing_staff",
  "enquiries_staff",
  "content_editor",
  "admin",
];

function assignable(id: string, level: string) {
  if (level !== "owner" && level !== "admin") return [];

  return choices.filter(choice =>
    canAssignRole({ id, level, enabled: true }, choice)
  );
}

function manageable(id: string, actor: string, target: string) {
  return (
    assignable(id, actor).some(choice => choice === target) ||
    (actor === "owner" && (target === "editor" || target === "viewer"))
  );
}

type Staff = {
  id: string;
  name: string;
  email: string;
  level: string;
  enabled: number;
};

function finish(message: string): never {
  redirect(path + "?msg=" + encodeURIComponent(message));
}

async function manage(form: FormData) {
  "use server";

  const { user: owner, level: actorLevel, can } = await requireStaff();

  if (!can("staff.manage")) {
    finish("Staff access required.");
  }

  const db = env.DB;
  const field = (key: string) => String(form.get(key) ?? "");

  const op = field("op");
  const level = field("level");
  const id = op === "create" ? crypto.randomUUID() : field("id");
  const now = Date.now();

  const sql = (
    statement: string,
    ...args: (string | number)[]
  ) => db.prepare(statement).bind(...args);

  const operations = [
    "create",
    "save",
    "suspend",
    "enable",
    "revoke",
    "reset",
  ];

  if (!operations.includes(op) || !id || id === owner.id) {
    finish("Invalid request.");
  }

  let targetLevel = "";

  if (op !== "create") {
    const target = await sql(
      `SELECT level
       FROM staff_access
       WHERE user_id = ?`,
      id,
    ).first<{ level: string }>();

    if (!target || !manageable(owner.id, actorLevel, target.level)) {
      finish("Protected account.");
    }

    targetLevel = target.level;
  }

  if (
    (op === "create" || op === "save") &&
    !assignable(owner.id, actorLevel).some(choice => choice === level)
  ) {
    finish("Invalid role.");
  }

  const account = await sql(
    `SELECT password_hash
     FROM users
     WHERE id = ?`,
    owner.id,
  ).first<{ password_hash: string }>();

  if (
    !account ||
    !(await verifyPassword(field("ownerPassword"), account.password_hash))
  ) {
    finish("Password confirmation failed.");
  }

  // Recheck authority inside the same D1 batch as the writes.
  // The CHECK constraint from migration 0009 aborts a stale request.
  const statements = [
    sql(
      `INSERT INTO staff_change_guard (authorized)
       SELECT EXISTS (
         SELECT 1
         FROM staff_access a
         JOIN users u ON u.id = a.user_id
         WHERE a.user_id = ?
           AND a.level = ?
           AND a.enabled = 1
           AND u.password_hash = ?
           AND (a.level <> 'owner' OR u.role = 'admin')
       ) AND (
         ? = 'create' OR EXISTS (
           SELECT 1
           FROM staff_access
           WHERE user_id = ? AND level = ?
         )
       )`,
      owner.id,
      actorLevel,
      account.password_hash,
      op,
      id,
      targetLevel,
    ),
    db.prepare("DELETE FROM staff_change_guard"),
  ];

  if (op === "create" || op === "reset") {
    const password = field("password");

    if (
      password.length < 15 ||
      new TextEncoder().encode(password).length > 72 ||
      password !== field("confirm") ||
      password === field("ownerPassword")
    ) {
      finish(
        "Use a different matching password of at least 15 characters and at most 72 UTF-8 bytes.",
      );
    }

    const hash = await hashPassword(password);

    if (op === "create") {
      const name = field("name").trim();
      const email = field("email").trim().toLowerCase();

      if (!name || name.length > 100 || !z.email().safeParse(email).success) {
        finish("Check the name and email.");
      }

      const duplicate = await sql(
        `SELECT id
         FROM users
         WHERE lower(email) = ?`,
        email,
      ).first();

      if (duplicate) {
        finish("Email already registered.");
      }

      statements.push(
        sql(
          `INSERT INTO users (
             id, name, email, password_hash, role, created_at, updated_at
           )
           VALUES (?, ?, ?, ?, 'editor', ?, ?)`,
          id,
          name,
          email,
          hash,
          now,
          now,
        ),
        sql(
          `INSERT INTO staff_access (user_id, level)
           VALUES (?, ?)`,
          id,
          level,
        ),
      );
    } else {
      statements.push(
        sql(
          `UPDATE users
           SET password_hash = ?, updated_at = ?
           WHERE id = ?`,
          hash,
          now,
          id,
        ),
      );
    }
  }

  if (op === "save") {
    statements.push(
      sql(
        `UPDATE staff_access
         SET level = ?
         WHERE user_id = ?`,
        level,
        id,
      ),
      sql(
        `DELETE FROM staff_permissions
         WHERE user_id = ?`,
        id,
      ),
    );

    for (const key of editablePermissions) {
      const value = field(key);

      if (value === "default") continue;

      if (value !== "allow" && value !== "deny") {
        finish("Incomplete permissions.");
      }

      statements.push(
        sql(
          `INSERT INTO staff_permissions (user_id, permission, allowed)
           VALUES (?, ?, ?)`,
          id,
          key,
          value === "allow" ? 1 : 0,
        ),
      );
    }
  }

  if (op === "enable" || op === "suspend") {
    statements.push(
      sql(
        `UPDATE staff_access
         SET enabled = ?
         WHERE user_id = ?`,
        op === "enable" ? 1 : 0,
        id,
      ),
    );
  }

  if (op !== "create") {
    statements.push(
      sql("DELETE FROM sessions WHERE user_id = ?", id),
      sql("DELETE FROM password_reset_tokens WHERE user_id = ?", id),
    );
  }

  try {
    await db.batch(statements);
  } catch {
    finish("Could not save. Check database configuration and account details.");
  }

  await auditLog(
    owner,
    "staff." + op,
    "user",
    id,
    op === "save" || op === "create" ? { level } : {},
  );

  revalidatePath(path);
  finish("Staff account updated.");
}

const input = "min-w-0 w-full rounded border p-2";

function Passwords() {
  return (
    <>
      <input
        className={input}
        type="password"
        name="password"
        placeholder="New staff password (15+ characters)"
        autoComplete="new-password"
        minLength={15}
        required
      />

      <input
        className={input}
        type="password"
        name="confirm"
        placeholder="Repeat new password"
        autoComplete="new-password"
        required
      />
    </>
  );
}

function ConfirmOwner() {
  return (
    <input
      className={input}
      type="password"
      name="ownerPassword"
      placeholder="Your current password"
      autoComplete="current-password"
      required
    />
  );
}

function Role({
  roles,
  level,
}: {
  roles: string[];
  level: string;
}) {
  return (
    <select
      className={input}
      name="level"
      aria-label="Role"
      defaultValue={level}
    >
      {!roles.includes(level) && (
        <option value={level} disabled>
          Choose a role
        </option>
      )}

      {roles.map(role => (
        <option key={role} value={role}>
          {role.replaceAll("_", " ")}
        </option>
      ))}
    </select>
  );
}

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>;
}) {
  const { level: actorLevel, can, user } = await requireStaff();

  if (!can("staff.manage")) {
    redirect("/admin?error=forbidden");
  }

  const roles = assignable(user.id, actorLevel);
  const { msg } = await searchParams;

  const [staff, overrides] = await Promise.all([
    env.DB.prepare(`
      SELECT u.id, u.name, u.email, a.level, a.enabled
      FROM users u
      JOIN staff_access a ON u.id = a.user_id
      ORDER BY u.name
    `).all<Staff>(),

    env.DB.prepare(`
      SELECT user_id, permission, allowed
      FROM staff_permissions
    `).all<{
      user_id: string;
      permission: string;
      allowed: number;
    }>(),
  ]);

  const successors = staff.results.filter(
    member =>
      member.id !== user.id &&
      member.enabled === 1 &&
      choices.some(role => role === member.level),
  );


  const card = "min-w-0 space-y-3 rounded-xl border bg-white p-5";
  const btn = "rounded bg-ink px-4 py-2 text-white";

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold">Staff and permissions</h1>

      {msg && <p role="status">{msg}</p>}

      <form action={manage} className={card}>
        <h2>Add staff member</h2>

        <input
          className={input}
          name="name"
          placeholder="Full name"
          required
        />

        <input
          className={input}
          type="email"
          name="email"
          placeholder="Staff email"
          required
        />

        <Role roles={roles} level="" />
        <Passwords />
        <ConfirmOwner />

        <button className={btn} name="op" value="create">
          Create account
        </button>
      </form>

      <p>
        Changing access signs the staff member out and invalidates outstanding
        reset links.
      </p>

      {staff.results.map(staffMember => (
        <details key={staffMember.id} className={card}>
          <summary className="cursor-pointer break-words">
            {staffMember.name} · {staffMember.email} · {staffMember.level} ·{" "}
            {staffMember.enabled ? "Active" : "Suspended"}
          </summary>

          {staffMember.id !== user.id &&
            manageable(user.id, actorLevel, staffMember.level) && (
              <>
                <form action={manage} className="space-y-3">
                  <input type="hidden" name="id" value={staffMember.id} />

                  <Role roles={roles} level={staffMember.level} />

                  {editablePermissions.map(key => {
                    const permission = overrides.results.find(
                      row =>
                        row.user_id === staffMember.id &&
                        row.permission === key,
                    );

                    return (
                      <label
                        key={key}
                        className="flex flex-wrap justify-between gap-2"
                      >
                        {key}

                        <select
                          name={key}
                          defaultValue={
                            permission
                              ? permission.allowed
                                ? "allow"
                                : "deny"
                              : "default"
                          }
                        >
                          <option value="default">Role default</option>
                          <option value="allow">Allow</option>
                          <option value="deny">Deny</option>
                        </select>
                      </label>
                    );
                  })}

                  <ConfirmOwner />

                  <div className="flex flex-wrap gap-2">
                    <button className={btn} name="op" value="save">
                      Save access
                    </button>

                    <button className={btn} name="op" value="revoke">
                      Sign out everywhere
                    </button>

                    <button
                      className={btn}
                      name="op"
                      value={staffMember.enabled ? "suspend" : "enable"}
                    >
                      {staffMember.enabled ? "Suspend" : "Reactivate"}
                    </button>
                  </div>
                </form>

                <details>
                  <summary>Reset staff password</summary>

                  <form action={manage} className="space-y-3">
                    <input type="hidden" name="id" value={staffMember.id} />

                    <Passwords />
                    <ConfirmOwner />

                    <button className={btn} name="op" value="reset">
                      Reset password
                    </button>
                  </form>
                </details>
              </>
            )}
        </details>
      ))}
            {actorLevel === "owner" && (
        <details className={card}>
          <summary className="cursor-pointer font-semibold">
            Transfer ownership
          </summary>

          {successors.length === 0 ? (
            <p className="text-sm">
              Add or enable a staff member before transferring ownership.
            </p>
          ) : (
            <form action={transferOwnership} className="space-y-4">
              <p className="text-sm">
                The selected person will become the sole Owner. You will become
                an Admin. Both of you will need to sign in again.
              </p>

              <label className="block space-y-1">
                <span>New Owner</span>
                <select
                  className={input}
                  name="successor"
                  defaultValue=""
                  required
                >
                  <option value="" disabled>
                    Choose a staff member
                  </option>
                  {successors.map(member => (
                    <option key={member.id} value={member.id}>
                      {member.name} — {member.email}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span>Your current password</span>
                <input
                  className={input}
                  type="password"
                  name="currentPassword"
                  autoComplete="current-password"
                  required
                />
              </label>

              <label className="flex items-start gap-2 text-sm">
                <input
                  className="mt-1"
                  type="checkbox"
                  name="confirmed"
                  value="yes"
                  required
                />
                <span>
                  I have confirmed this person can sign in through Cloudflare
                  Access, and I want to transfer ownership to them.
                </span>
              </label>

              <button className={btn} type="submit">
                Transfer ownership
              </button>
            </form>
          )}
        </details>
      )}
    </section>
  );
}