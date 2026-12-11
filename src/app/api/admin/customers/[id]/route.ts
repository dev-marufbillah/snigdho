import { z } from "zod";
import { connectDB } from "@/lib/db/connect";
import { Address, Order, User } from "@/models";
import { getCurrentAdmin, revokeUserSessions } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { fail, ok, parseBody, guard } from "@/lib/api";
import { logActivity } from "@/lib/auth/activity";

type Params = { params: Promise<{ id: string }> };

const patchSchema = z.object({ isActive: z.boolean() });

export const GET = guard(async (_request: Request, context: Params) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "customers:read")) return fail("You do not have permission.", 403);

  await connectDB();
  const { id } = await context.params;
  const customer = await User.findOne({ _id: id, role: "customer" })
    .select("name email phone isActive createdAt lastLoginAt")
    .lean();
  if (!customer) return fail("Customer not found.", 404);

  const [orders, addresses] = await Promise.all([
    Order.find({ user: id }).sort({ createdAt: -1 }).limit(50).lean(),
    Address.find({ user: id }).lean(),
  ]);

  return ok({ customer, orders, addresses });
});

/** PATCH — activate / deactivate a customer account. */
export const PATCH = guard(async (request: Request, context: Params) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "customers:write")) return fail("You do not have permission.", 403);

  const payload = await parseBody(request, patchSchema);
  await connectDB();
  const { id } = await context.params;

  const updated = await User.findOneAndUpdate(
    { _id: id, role: "customer" },
    { $set: { isActive: payload.isActive } },
    { new: true },
  ).lean();
  if (!updated) return fail("Customer not found.", 404);

  /* Deactivating must end the customer's live sessions now, not when the cookie expires. */
  if (!payload.isActive) await revokeUserSessions(id);

  await logActivity({
    actor: admin, action: "customer.status", entity: "User", entityId: id,
    details: payload.isActive ? "activated" : "deactivated",
  });
  return ok({ isActive: updated.isActive });
});
