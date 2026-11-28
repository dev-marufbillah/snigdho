import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/account/AuthShell";
import { ResetPasswordForm } from "@/components/account/AuthForms";

export const metadata: Metadata = { title: "Set a New Password", robots: { index: false, follow: false } };

type SearchParams = Promise<{ token?: string }>;

export default async function ResetPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  const { token } = await searchParams;
  return (
    <AuthShell title="Set a new password" subtitle="Choose a strong password you have not used before.">
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="text-sm text-muted">
          This link is missing its token.{" "}
          <Link href="/forgot-password" className="text-brown underline">Request a new one</Link>.
        </div>
      )}
    </AuthShell>
  );
}
