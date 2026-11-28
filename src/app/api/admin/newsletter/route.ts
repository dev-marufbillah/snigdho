import { connectDB } from "@/lib/db/connect";
import { NewsletterSubscriber } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { fail, ok, guard } from "@/lib/api";

export const GET = guard(async (request: Request) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "newsletter:read")) return fail("You do not have permission.", 403);

  await connectDB();
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const limit = 30;
  const [items, total] = await Promise.all([
    NewsletterSubscriber.find({}).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    NewsletterSubscriber.countDocuments({}),
  ]);
  return ok({ items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
});
