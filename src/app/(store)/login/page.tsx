import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/account/AuthShell";
import { LoginForm } from "@/components/account/AuthForms";
import { getCustomerSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sign In", robots: { index: false, follow: false } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getCustomerSession();
  const { next } = await searchParams;
  // Only in-site paths are accepted, so ?next= can never bounce off the site.
  const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
  if (session) redirect(target);
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to track orders, save favourites and check out faster.">
      <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
