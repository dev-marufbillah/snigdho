import { connectDB } from "@/lib/db/connect";
import { Courier, Order, type IOrder } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { fail, ok, guard } from "@/lib/api";
import type { FilterQuery } from "mongoose";

/** GET /api/admin/orders — searchable, filterable order list. */
export const GET = guard(async (request: Request) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "orders:read")) return fail("You do not have permission.", 403);

  await connectDB();
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 20)));
  const q = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status");

  const filter: FilterQuery<IOrder> = {};
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ orderNumber: rx }, { "customer.name": rx }, { "customer.phone": rx }, { "customer.email": rx }];
  }
  if (status && status !== "all") filter.status = status;

  const [items, total, partners] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Order.countDocuments(filter),
    /*
     * The list screen books parcels too, so it needs the partners as one compact list. Sending it
     * with the page saves the table a second round trip before its courier buttons can work.
     */
    Courier.find({ isActive: true }).select("name deliveryCharge").sort({ order: 1, name: 1 }).lean(),
  ]);

  return ok({
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    couriers: partners.map((partner) => ({
      _id: String(partner._id),
      name: partner.name,
      deliveryCharge: partner.deliveryCharge ?? 0,
    })),
  });
});
