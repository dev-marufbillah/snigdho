import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminPageHeader } from "@/components/admin/ui";
import { CouponManager } from "@/components/admin/CouponManager";
import { connectDB } from "@/lib/db/connect";
import { Coupon, type ICoupon } from "@/models";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Coupons" };

export default async function AdminCouponsPage() {
  await requireAdmin("coupons:write");
  await connectDB();
  const coupons = await Coupon.find({}).sort({ createdAt: -1 }).lean<ICoupon[]>();

  return (
    <div>
      <AdminPageHeader
        title="Discounts & coupons"
        description="Coupons are validated on the server at checkout — the browser can never fake a discount."
      />
      <CouponManager
        coupons={coupons.map((coupon) => ({
          _id: String(coupon._id),
          code: coupon.code,
          description: coupon.description ?? "",
          type: coupon.type,
          value: coupon.value,
          minOrderAmount: coupon.minOrderAmount,
          maxDiscount: coupon.maxDiscount ?? null,
          usageLimit: coupon.usageLimit ?? null,
          usedCount: coupon.usedCount,
          perCustomerLimit: coupon.perCustomerLimit,
          expiresAt: coupon.expiresAt ? new Date(coupon.expiresAt).toISOString().slice(0, 10) : "",
          isActive: coupon.isActive,
        }))}
      />
    </div>
  );
}
