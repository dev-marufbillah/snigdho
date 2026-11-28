import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminPageHeader } from "@/components/admin/ui";
import { ReviewsTable } from "@/components/admin/ReviewsTable";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reviews" };

export default async function AdminReviewsPage() {
  await requireAdmin("reviews:write");
  return (
    <div>
      <AdminPageHeader
        title="Product reviews"
        description="Approve reviews before they appear on the storefront. Ratings recalculate automatically."
      />
      <ReviewsTable />
    </div>
  );
}
