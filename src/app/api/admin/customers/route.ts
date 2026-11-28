import { connectDB } from "@/lib/db/connect";
import { Order, User, type IUser } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { fail, ok, guard } from "@/lib/api";
import type { FilterQuery } from "mongoose";

/** GET /api/admin/customers — customers derived from accounts and orders. */
export const GET = guard(async (request: Request) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "customers:read")) return fail("You do not have permission.", 403);

  await connectDB();
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 20)));
  const q = url.searchParams.get("q")?.trim();

  const filter: FilterQuery<IUser> = { role: "customer" };
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }

  const [customers, total] = await Promise.all([
    User.find(filter).select("name email phone isActive createdAt lastLoginAt").sort({ createdAt: -1 })
      .skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  // Attach order counts / lifetime value in one aggregate.
  const ids = customers.map((c) => c._id);
  const stats = await Order.aggregate<{ _id: string; orders: number; spent: number; lastOrder: Date }>([
    { $match: { user: { $in: ids } } },
    {
      $group: {
        _id: "$user",
        orders: { $sum: 1 },
        spent: { $sum: "$total" },
        lastOrder: { $max: "$createdAt" },
      },
    },
  ]);
  const statMap = new Map(stats.map((s) => [String(s._id), s]));

  return ok({
    items: customers.map((c) => ({
      ...c,
      orderCount: statMap.get(String(c._id))?.orders ?? 0,
      lifetimeValue: statMap.get(String(c._id))?.spent ?? 0,
      lastOrderAt: statMap.get(String(c._id))?.lastOrder ?? null,
    })),
    total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)),
  });
});
