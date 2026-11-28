import { connectDB } from "@/lib/db/connect";
import { ShippingSettings } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { shippingSchema } from "@/lib/validations";
import { fail, ok, parseBody, guard } from "@/lib/api";
import { logActivity } from "@/lib/auth/activity";
import { revalidatePath } from "next/cache";

export const GET = guard(async () => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "shipping:write")) return fail("You do not have permission.", 403);
  await connectDB();
  const settings = await ShippingSettings.findOne({ key: "shipping" }).lean();
  return ok(settings);
});

export const PUT = guard(async (request: Request) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "shipping:write")) return fail("You do not have permission.", 403);

  const payload = await parseBody(request, shippingSchema);
  await connectDB();
  await ShippingSettings.findOneAndUpdate(
    { key: "shipping" },
    { $set: { ...payload, key: "shipping" } },
    { upsert: true },
  );

  await logActivity({ actor: admin, action: "shipping.update", entity: "ShippingSettings" });
  revalidatePath("/checkout");
  revalidatePath("/admin/shipping");
  return ok({ updated: true });
});
