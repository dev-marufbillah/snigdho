import { connectDB } from "@/lib/db/connect";
import { User } from "@/models";
import { getCurrentAdmin, hashPassword } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { adminUserSchema } from "@/lib/validations";
import { fail, ok, parseBody, guard } from "@/lib/api";
import { logActivity } from "@/lib/auth/activity";

/** POST /api/admins — Super Admin only: create another admin user. */
export const POST = guard(async (request: Request) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "admins:write")) return fail("Only a Super Admin can add admins.", 403);

  const payload = await parseBody(request, adminUserSchema);
  if (!payload.password) return fail("A password is required for a new admin.", 422);

  await connectDB();
  const exists = await User.exists({ email: payload.email });
  if (exists) return fail("An account with that email already exists.", 409);

  const created = await User.create({
    name: payload.name,
    email: payload.email,
    passwordHash: await hashPassword(payload.password),
    role: payload.role,
    isActive: payload.isActive,
    emailVerified: true,
  });

  await logActivity({
    actor: admin, action: "admin.create", entity: "AdminUser",
    entityId: String(created._id), details: `${payload.email} · ${payload.role}`,
  });
  return ok({ id: String(created._id) }, { status: 201 });
});
