import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminPageHeader } from "@/components/admin/ui";
import { NewsletterTable } from "@/components/admin/NewsletterTable";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Newsletter" };

export default async function AdminNewsletterPage() {
  await requireAdmin("newsletter:read");
  return (
    <div>
      <AdminPageHeader title="Newsletter subscribers" description="Everyone who signed up from the storefront." />
      <NewsletterTable />
    </div>
  );
}
