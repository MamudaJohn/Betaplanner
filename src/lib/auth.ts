import { cookies, headers } from "next/headers";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { redirect } from "next/navigation";
// import { and, eq, gt, isNull } from "drizzle-orm";
import { env } from "cloudflare:workers";

export const SESSION_COOKIE = "bp_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: "admin" | "editor";
};

/** Returns the configured secret used to sign admin session cookies. */
function authSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();

  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 characters.");
  }

  return secret;
}

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function hmac(value: string): string {
  return crypto.createHmac("sha256", authSecret()).update(value).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string): Promise<void> {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await env.DB.prepare(`
    INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).bind(
    crypto.randomUUID(),
    userId,
    sha256(token),
    expiresAt.getTime(),
    Date.now(),
  ).run();
  const payload = `${token}.${expiresAt.getTime()}`;
  const value = `${payload}.${hmac(payload)}`;
  (await cookies()).set(SESSION_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE)?.value;
  if (raw) {
    const [token] = raw.split(".");
    if (token) {
      await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?")
        .bind(sha256(token))
        .run();
    }
  }
  jar.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getAuthUser(): Promise<AuthUser | null> {
  try {
    const raw = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!raw) return null;
    const parts = raw.split(".");
    if (parts.length !== 3) return null;
    const [token, expRaw, sig] = parts;
    if (!token || !expRaw || !sig) return null;
    const payload = `${token}.${expRaw}`;
    const expected = hmac(payload);
    const a = Buffer.from(sig, "hex");
    const b = Buffer.from(expected, "hex");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    if (Number(expRaw) < Date.now()) return null;
    return await env.DB.prepare(`
      SELECT u.id, u.email, u.name, u.role
      FROM sessions AS s
      JOIN users AS u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ?
      LIMIT 1
    `).bind(sha256(token), Date.now()).first<AuthUser>();
  } catch {
    return null;
  }
}

/** Require an authenticated user, otherwise redirect to the admin login. */
export async function requireUser(): Promise<AuthUser> {
  const user = await getAuthUser();
  if (!user) redirect("/admin/login");
  return user;
}

/** Require an administrator role. */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/admin?error=forbidden");
  return user;
}

export async function createPasswordResetToken(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();

  await env.DB.prepare(`
    INSERT INTO password_reset_tokens
      (id, user_id, token_hash, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).bind(
    crypto.randomUUID(),
    userId,
    sha256(token),
    now + 60 * 60 * 1000,
    now,
  ).run();

  return token;
}

export async function consumePasswordResetToken(
  token: string,
  newPassword: string,
): Promise<boolean> {
  const tokenHash = sha256(token);
  const validUser = `
    SELECT user_id FROM password_reset_tokens
    WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?
  `;

  // Avoid doing an expensive password hash for an invalid or expired token.
  const candidate = await env.DB.prepare(validUser)
    .bind(tokenHash, Date.now())
    .first<{ user_id: string }>();

  if (!candidate) return false;

  const passwordHash = await hashPassword(newPassword);
  const now = Date.now();

  // Recheck eligibility inside the transaction. Mark the token used last,
  // so each statement tests the same unused token.
  const [, , claim] = await env.DB.batch([
    env.DB.prepare(`
      UPDATE users SET password_hash = ?, updated_at = ?
      WHERE id = (${validUser})
    `).bind(passwordHash, now, tokenHash, now),

    env.DB.prepare(`
      DELETE FROM sessions WHERE user_id = (${validUser})
    `).bind(tokenHash, now),

    env.DB.prepare(`
      UPDATE password_reset_tokens SET used_at = ?
      WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?
    `).bind(now, tokenHash, now),
  ]);

  return claim.meta.changes === 1;
}

export async function getClientIp(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null;
}
