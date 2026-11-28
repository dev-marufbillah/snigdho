import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminPageHeader } from "@/components/admin/ui";
import { CustomersTable } from "@/components/admin/CustomersTable";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Customers" };

export default async function AdminCustomersPage() {
  await requireAdmin("customers:read");
  return (
    <div>
      <AdminPageHeader
        title="Customers"
        description="Every registered customer with order history and lifetime value. Deactivating an account blocks sign-in immediately."
      />
      <CustomersTable />
    </div>
  );
}
