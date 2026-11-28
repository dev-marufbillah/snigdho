import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminPageHeader } from "@/components/admin/ui";
import { OrdersTable } from "@/components/admin/OrdersTable";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Orders" };

export default async function AdminOrdersPage() {
  await requireAdmin("orders:read");
  return (
    <div>
      <AdminPageHeader
        title="Orders"
        description="Confirm, pack, ship and track every order. Cancelling an order restores its stock automatically."
      />
      <OrdersTable />
    </div>
  );
}
