import type { Metadata } from "next";
import Link from "next/link";
import { Card, FormAlert } from "@/components/ui";
import { LoginForm } from "@/components/admin/login-form";
import { loginAction } from "@/lib/actions/auth";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const reset = params.reset === "1";

  return (
    <Card>
      <h1 className="font-serif text-2xl font-medium text-ink">Sign in</h1>
      <p className="mt-1 text-sm text-muted">
        Staff access only. This area is not linked from the public site.
      </p>
      {reset ? (
        <div className="mt-5">
          <FormAlert tone="success">Your password has been updated — please sign in.</FormAlert>
        </div>
      ) : null}
      <div className="mt-6">
        <LoginForm action={loginAction} />
      </div>
      <p className="mt-6 text-center text-sm text-muted">
        Forgotten your password?{" "}
        <Link
          href="/admin/forgot-password"
          className="font-medium text-ink underline underline-offset-4"
        >
          Reset it
        </Link>
      </p>
    </Card>
  );
}
