import { connectDB } from "@/lib/db/connect";
import { ContactMessage } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { fail, ok, guard } from "@/lib/api";

/**
 * GET /api/admin/messages — the contact inbox.
 * `?status=new` filters the unread queue; `?q=` searches name / email / subject.
 */
export const GET = guard(async (request: Request) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "messages:read")) return fail("You do not have permission.", 403);

  await connectDB();
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const limit = 20;
  const status = url.searchParams.get("status");
  const q = url.searchParams.get("q")?.trim();

  const filter: Record<string, unknown> = {};
  if (status && ["new", "read", "replied", "closed"].includes(status)) filter.status = status;
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { email: rx }, { subject: rx }];
  }

  const [items, total, unread] = await Promise.all([
    ContactMessage.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    ContactMessage.countDocuments(filter),
    ContactMessage.countDocuments({ status: "new" }),
  ]);

  return ok({ items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)), unread });
});
