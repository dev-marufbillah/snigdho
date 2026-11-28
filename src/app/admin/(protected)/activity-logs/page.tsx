import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminPageHeader } from "@/components/admin/ui";
import { ActivityLogTable } from "@/components/admin/ActivityLogTable";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Activity Logs" };

export default async function AdminActivityLogsPage() {
  await requireAdmin("logs:read");
  return (
    <div>
      <AdminPageHeader
        title="Activity logs"
        description="An audit trail of every important admin action — product changes, order status updates, settings."
      />
      <ActivityLogTable />
    </div>
  );
}
