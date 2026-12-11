import { connectDB } from "@/lib/db/connect";
import { User, Address } from "@/models";
import { createSession, getCustomerSession, hashPassword, revokeUserSessions, verifyPassword } from "@/lib/auth/session";
import { changePasswordSchema, profileSchema } from "@/lib/validations";
import { fail, ok, parseBody, guard } from "@/lib/api";

/** PATCH /api/account — update profile details. */
export const PATCH = guard(async (request: Request) => {
  const session = await getCustomerSession();
  if (!session) return fail("You need to sign in.", 401);

  const payload = await parseBody(request, profileSchema);
  await connectDB();
  await User.updateOne(
    { _id: session.sub },
    { $set: { name: payload.name, phone: payload.phone || undefined } },
  );
  return ok({ updated: true });
});

/** PUT /api/account — change password. */
export const PUT = guard(async (request: Request) => {
  const session = await getCustomerSession();
  if (!session) return fail("You need to sign in.", 401);

  const payload = await parseBody(request, changePasswordSchema);
  await connectDB();
  const user = await User.findById(session.sub).select("+passwordHash");
  if (!user) return fail("Account not found.", 404);

  const valid = await verifyPassword(payload.currentPassword, user.passwordHash);
  if (!valid) return fail("Your current password is incorrect.", 400);

  user.passwordHash = await hashPassword(payload.newPassword);
  await user.save();

  /*
   * A password change must end every other session: otherwise a device that still holds an old
   * cookie keeps its access, which defeats the point of changing the password.
   * The current device is re-issued a session straight away so the customer is not logged out.
   */
  await revokeUserSessions(session.sub);
  await createSession({
    _id: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role,
    tokenVersion: ((user as unknown as { tokenVersion?: number }).tokenVersion ?? 0) + 1,
  });
  return ok({ updated: true });
});

/** GET /api/account — profile + saved addresses. */
export const GET = guard(async () => {
  const session = await getCustomerSession();
  if (!session) return fail("You need to sign in.", 401);
  await connectDB();
  const [user, addresses] = await Promise.all([
    User.findById(session.sub).lean(),
    Address.find({ user: session.sub }).sort({ isDefault: -1, createdAt: -1 }).lean(),
  ]);
  if (!user) return fail("Account not found.", 404);
  const { passwordHash: _ignored, ...safe } = user as unknown as Record<string, unknown>;
  void _ignored;
  return ok({ user: safe, addresses });
});
