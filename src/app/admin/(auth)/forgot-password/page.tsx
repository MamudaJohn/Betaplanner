import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui";
import { ForgotForm } from "@/components/admin/forgot-form";
import { forgotPasswordAction } from "@/lib/actions/auth";

export const metadata: Metadata = {
  title: "Reset admin password",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <Card>
      <h1 className="font-serif text-2xl font-medium text-ink">Reset your password</h1>
      <p className="mt-1 text-sm text-muted">
        Enter your staff email address and we&apos;ll send a secure reset link.
      </p>
      <div className="mt-6">
        <ForgotForm action={forgotPasswordAction} />
      </div>
      <p className="mt-6 text-center text-sm text-muted">
        Remembered it?{" "}
        <Link href="/admin/login" className="font-medium text-ink underline underline-offset-4">
          Back to sign in
        </Link>
      </p>
    </Card>
  );
}
