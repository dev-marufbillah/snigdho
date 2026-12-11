import { z } from "zod";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/models";
import { getCurrentAdmin, revokeUserSessions } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { fail, ok, parseBody, guard } from "@/lib/api";
import { logActivity } from "@/lib/auth/activity";

type Params = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  role: z.enum(["super_admin", "admin", "manager", "editor", "order_manager"]).optional(),
  isActive: z.boolean().optional(),
});

export const PATCH = guard(async (request: Request, context: Params) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "admins:write")) return fail("Only a Super Admin can change roles.", 403);

  const payload = await parseBody(request, patchSchema);
  const { id } = await context.params;

  // Guard against an admin locking themselves out.
  if (id === String(admin._id)) {
    return fail("You cannot change your own role or status.", 400);
  }

  await connectDB();
  /* Never leave the shop without a Super Admin — the same rule the delete path enforces. */
  if (payload.role && payload.role !== "super_admin") {
    const target = await User.findOne({ _id: id, role: { $ne: "customer" } }).select("role").lean<{ role: string }>();
    if (target?.role === "super_admin") {
      const supers = await User.countDocuments({ role: "super_admin", isActive: true });
      if (supers <= 1) return fail("At least one active Super Admin must remain.", 400);
    }
  }

  const updated = await User.findOneAndUpdate(
    { _id: id, role: { $ne: "customer" } },
    { $set: payload },
    { new: true },
  ).lean();
  if (!updated) return fail("Admin not found.", 404);

  /*
   * A demotion or deactivation must take effect now: bump the session version so every open cookie
   * for that person is rejected on its next request (readSession re-checks the live role too).
   */
  await revokeUserSessions(id);

  await logActivity({
    actor: admin, action: "admin.update", entity: "AdminUser", entityId: id,
    details: JSON.stringify(payload),
  });
  return ok({ updated: true });
});

export const DELETE = guard(async (_request: Request, context: Params) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "admins:write")) return fail("Only a Super Admin can remove admins.", 403);

  const { id } = await context.params;
  if (id === String(admin._id)) return fail("You cannot remove your own account.", 400);

  await connectDB();
  // Never allow removing the last remaining Super Admin.
  const target = await User.findOne({ _id: id, role: { $ne: "customer" } }).lean();
  if (!target) return fail("Admin not found.", 404);

  if (target.role === "super_admin") {
    const superAdmins = await User.countDocuments({ role: "super_admin", isActive: true });
    if (superAdmins <= 1) return fail("At least one active Super Admin must remain.", 400);
  }

  await User.findByIdAndDelete(id);
  await logActivity({ actor: admin, action: "admin.delete", entity: "AdminUser", entityId: id });
  return ok({ deleted: true });
});
