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

  /*
   * Merge on the way in. `$set` with a whole nested group replaces it, so a client that sends
   * `payments: { bkash }` silently deletes `nagad`/`bank`/`logos`, and one that sends
   * `whatsapp: { enabled }` deletes `number` and `message` — which is what broke the Store Settings
   * screen. Writing one dotted path per leaf keeps every sibling that the request did not mention.
   */
  const $set: Record<string, unknown> = { key: "site" };
  for (const [key, value] of Object.entries(payload)) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      for (const [inner, innerValue] of Object.entries(value as Record<string, unknown>)) {
        if (innerValue && typeof innerValue === "object" && !Array.isArray(innerValue)) {
          for (const [leaf, leafValue] of Object.entries(innerValue as Record<string, unknown>)) {
            $set[`${key}.${inner}.${leaf}`] = leafValue;
          }
        } else {
          $set[`${key}.${inner}`] = innerValue;
        }
      }
    } else {
      $set[key] = value;
    }
  }

  /*
   * `$set` on a dotted path cannot create a missing parent from nothing on an upsert, and it does
   * not apply schema defaults to untouched siblings — so fall back to a plain merge for a brand-new
   * document.
   */
  const existing = await SiteSettings.findOne({ key: "site" }).lean();
  if (!existing) {
    await SiteSettings.create({ ...payload, key: "site" });
  } else {
    await SiteSettings.updateOne({ key: "site" }, { $set });
  }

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
