import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/account/AuthShell";
import { RegisterForm } from "@/components/account/AuthForms";
import { getCustomerSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Create Account", robots: { index: false, follow: false } };

export default async function RegisterPage() {
  const session = await getCustomerSession();
  if (session) redirect("/account");
  return (
    <AuthShell title="Create your account" subtitle="Save your details, follow orders and keep a wishlist.">
      <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
