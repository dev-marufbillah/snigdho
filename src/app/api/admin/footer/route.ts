import { connectDB } from "@/lib/db/connect";
import { Footer } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { footerSchema } from "@/lib/validations";
import { fail, ok, parseBody, guard } from "@/lib/api";
import { logActivity } from "@/lib/auth/activity";
import { revalidatePath } from "next/cache";

export const GET = guard(async () => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "navigation:write")) return fail("You do not have permission.", 403);
  await connectDB();
  const footer = await Footer.findOne({ key: "footer" }).lean();
  return ok(footer);
});

export const PUT = guard(async (request: Request) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "navigation:write")) return fail("You do not have permission.", 403);

  const payload = await parseBody(request, footerSchema);
  await connectDB();
  await Footer.findOneAndUpdate({ key: "footer" }, { $set: { ...payload, key: "footer" } }, { upsert: true });

  await logActivity({ actor: admin, action: "footer.update", entity: "Footer" });
  revalidatePath("/");
  return ok({ updated: true });
});
