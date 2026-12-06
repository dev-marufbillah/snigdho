import { connectDB } from "@/lib/db/connect";
import { SiteSettings } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { siteSettingsSchema } from "@/lib/validations";
import { fail, ok, parseBody, guard } from "@/lib/api";
import { logActivity } from "@/lib/auth/activity";
import { revalidatePath, revalidateTag } from "next/cache";

export const GET = guard(async () => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "settings:write")) return fail("You do not have permission.", 403);
  await connectDB();
  const settings = await SiteSettings.findOne({ key: "site" }).lean();
  return ok(settings);
});

export const PUT = guard(async (request: Request) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "settings:write")) return fail("You do not have permission.", 403);

  const payload = await parseBody(request, siteSettingsSchema);
  await connectDB();
  await SiteSettings.findOneAndUpdate(
    { key: "site" },
    { $set: { ...payload, key: "site" } },
    { upsert: true },
  );

  await logActivity({ actor: admin, action: "settings.update", entity: "SiteSettings" });
  /*
   * Settings are read through `unstable_cache(..., { tags: ["site-settings"], revalidate: 300 })`
   * for the storefront shell. `revalidatePath("/")` alone left that cache entry alive, so a new
   * WhatsApp number / phone / announcement could take up to five minutes to appear — the admin
   * looked broken. Dropping the tag makes the change visible on the next request.
   */
  revalidateTag("site-settings");
  revalidatePath("/");
  revalidatePath("/admin/settings");
  return ok({ updated: true });
});
