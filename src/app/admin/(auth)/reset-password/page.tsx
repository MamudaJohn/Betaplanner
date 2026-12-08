import type { Metadata } from "next";
import Link from "next/link";
import { Card, FormAlert } from "@/components/ui";
import { ResetForm } from "@/components/admin/reset-form";
import { resetPasswordAction } from "@/lib/actions/auth";

export const metadata: Metadata = {
  title: "Set a new password",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";

  return (
    <Card>
      <h1 className="font-serif text-2xl font-medium text-ink">Set a new password</h1>
      <p className="mt-1 text-sm text-muted">Choose a new password for your staff account.</p>
      <div className="mt-6">
        {token ? (
          <ResetForm action={resetPasswordAction} token={token} />
        ) : (
          <FormAlert>
            This reset link is missing its token.{" "}
            <Link
              href="/admin/forgot-password"
              className="font-medium underline underline-offset-2"
            >
              Request a new link
            </Link>
            .
          </FormAlert>
        )}
      </div>
    </Card>
  );
}
