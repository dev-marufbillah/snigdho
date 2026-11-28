import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { Banner, type IBanner } from "@/models";
import { AdminPageHeader } from "@/components/admin/ui";
import { BannersManager } from "@/components/admin/BannersManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Banners" };

export default async function AdminBannersPage() {
  await requireAdmin("homepage:write");
  await connectDB();
  const banners = await Banner.find({}).sort({ order: 1 }).lean<IBanner[]>();
  return (
    <div>
      <AdminPageHeader
        title="Promotional banners"
        description="Full-width campaign banners shown between homepage sections."
      />
      <BannersManager
        banners={banners.map((banner) => ({
          _id: String(banner._id),
          title: banner.title,
          subtitle: banner.subtitle ?? "",
          description: banner.description ?? "",
          image: banner.image,
          ctaLabel: banner.ctaLabel ?? "",
          ctaUrl: banner.ctaUrl ?? "",
          placement: banner.placement,
          order: banner.order,
          isActive: banner.isActive,
        }))}
      />
    </div>
  );
}
