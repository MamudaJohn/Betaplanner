"use server";

import { redirect } from "next/navigation";
import { env } from "cloudflare:workers";
import type { AuthUser } from "@/lib/auth";
import { requireAdminOrigin } from "@/admin-gate";
import { permissionsFor } from "@/lib/access";
import {  consumePasswordResetToken,  createPasswordResetToken,  createSession,  destroySession,  getAuthUser,  verifyPassword,} from "@/lib/auth";
import {  forgotPasswordSchema,  loginSchema,  resetPasswordSchema,  zodIssues,  type ActionState,} from "@/lib/validation";
import { auditLog } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { SITE_NAME } from "@/lib/constants";

export async function loginAction(  _prev: ActionState,  formData: FormData,
): Promise<ActionState> {
  await requireAdminOrigin();
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password")});
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please check your email and password.",
      issues: zodIssues(parsed.error),
    };
  }
  const { email, password } = parsed.data;

  await requireAdminOrigin(email);

  const user = await env.DB.prepare(`
    SELECT id, email, name, role, password_hash AS passwordHash
    FROM users
    WHERE email = ?
    LIMIT 1
  `).bind(email.trim().toLowerCase())
    .first<AuthUser & { passwordHash: string }>();
  const valid = user ? await verifyPassword(password, user.passwordHash) : false;

  if (!user || !valid) {
    await auditLog(null, "auth.login.failed", "user", null, { email });
    return { ok: false, error: "Incorrect email or password." };
  }

  const access = await permissionsFor(user);

  if (!access.valid) {
    await auditLog(
      null,
      "auth.login.access_denied",
      "user",
      user.id,
      {},
    );

    return {
      ok: false,
      error: "Incorrect email or password.",
    };
  }

  await createSession(user.id);
  await auditLog(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    "auth.login",
    "user",
    user.id,
    {},
  );
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await requireAdminOrigin();
  const user = await getAuthUser();
  await destroySession();
  if (user) {
    await auditLog(user, "auth.logout", "user", user.id, {});
  }
  redirect("/admin/login");
}

export async function forgotPasswordAction(  _prev: ActionState,  formData: FormData,): Promise<ActionState> {
  await requireAdminOrigin();
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Enter a valid email address.",
      issues: zodIssues(parsed.error),
    };
  }
  const { email } = parsed.data;

  const identity = await requireAdminOrigin(email);

  const user = await env.DB.prepare(`
    SELECT id, email FROM users WHERE email = ? LIMIT 1
  `).bind(email.trim().toLowerCase())
    .first<{ id: string; email: string }>();

  if (user) {
    const token = await createPasswordResetToken(user.id);
    const link = `${identity.origin}/admin/reset-password?token=${token}`;
    await sendEmail({
      to: user.email,
      subject: `Reset your ${SITE_NAME} admin password`,
      text: [
        `A password reset was requested for your ${SITE_NAME} admin account.`,
        "",
        `Reset link (valid for 1 hour): ${link}`,
        "",
        "If you didn't request this, you can ignore this email — your password will stay the same.",
      ].join("\n"),
    });
    // if (result.sent) {
    //   console.log(`[auth] Password reset email sent to ${user.email}`);
    // } else {
    //   // No provider configured (or delivery failed): log the link server-side only.
    //   console.log(`[auth:reset-link] ${link}`);
    // }
    await auditLog(null, "auth.password_reset.requested", "user", user.id, {});
  }

  // Identical response either way, so account existence is never revealed.
  return {
    ok: true,
    message: "If an account exists for that email address, a reset link has been sent.",
  };
}

export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdminOrigin();
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please check the form and try again.",
      issues: zodIssues(parsed.error),
    };
  }
  const ok = await consumePasswordResetToken(parsed.data.token, parsed.data.password);
  if (!ok) {
    return {
      ok: false,
      error: "This reset link is invalid or has expired. Please request a new one.",
    };
  }
  await auditLog(null, "auth.password_reset.completed", "user", null, {});
  redirect("/admin/login?reset=1");
}
