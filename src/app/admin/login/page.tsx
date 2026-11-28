import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth/session";
import { Logo } from "@/components/shared/Logo";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = {
  title: "Admin Sign In",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) redirect("/admin/dashboard");

  return (
    <div className="grid min-h-[100svh] bg-ink text-ivory lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden p-14 lg:flex">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage: "url(/images/hero-3.jpg)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-ink via-ink/85 to-brown-dark/80" />
        <div className="relative">
          <Logo variant="light" />
        </div>
        <div className="relative max-w-sm">
          <p className="eyebrow text-ivory/50">Admin console</p>
          <h1 className="mt-4 font-serif text-[2.4rem] leading-[1.1]">
            Everything you sell,
            <br /> in one quiet place.
          </h1>
          <p className="mt-4 text-[13px] leading-relaxed text-ivory/60">
            Products, orders, customers, homepage content and settings — all live from a single secure
            dashboard.
          </p>
        </div>
        <p className="relative text-[10.5px] uppercase tracking-[0.24em] text-ivory/35">
          SNIGDHO FASHION · Internal use only
        </p>
      </div>

      <div className="flex flex-col justify-center bg-ivory px-6 py-16 text-ink md:px-16">
        <div className="mx-auto w-full max-w-sm">
          <div className="lg:hidden">
            <Logo />
          </div>
          <p className="eyebrow mt-10 text-brown">Secure access</p>
          <h2 className="mt-2 font-serif text-3xl">Admin sign in</h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
            Authorised staff only. All actions are logged.
          </p>
          <div className="mt-8">
            <AdminLoginForm />
          </div>
        </div>
      </div>
    </div>
  );
}
