import { connectDB } from "@/lib/db/connect";
import { Review } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { fail, ok, guard } from "@/lib/api";

export const GET = guard(async (request: Request) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "reviews:write")) return fail("You do not have permission.", 403);

  await connectDB();
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const limit = 20;
  const status = url.searchParams.get("status");

  const filter: Record<string, unknown> = {};
  if (status === "pending") filter.isApproved = false;
  if (status === "approved") filter.isApproved = true;

  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate("product", "name slug")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Review.countDocuments(filter),
  ]);

  return ok({ items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
});
