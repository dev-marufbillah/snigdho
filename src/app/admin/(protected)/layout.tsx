import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { getCurrentAdmin } from "@/lib/auth/session";
import { ROLE_PERMISSIONS } from "@/lib/permissions";
import { Providers } from "@/components/shared/Providers";
import type { AdminRole } from "@/models";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Snigdho Admin" },
  robots: { index: false, follow: false },
};

export default async function AdminProtectedLayout({ children }: { children: React.ReactNode }) {
  const admin = await getCurrentAdmin();
  // Server-side gate for every admin page — middleware alone is not enough.
  if (!admin) redirect("/admin/login");

  const role = admin.role as AdminRole;
  const permissions = ROLE_PERMISSIONS[role] ?? [];

  return (
    <Providers>
      <AdminShell
        role={role}
        userName={admin.name}
        userEmail={admin.email}
        permissions={permissions}
      >
        {children}
      </AdminShell>
    </Providers>
  );
}
