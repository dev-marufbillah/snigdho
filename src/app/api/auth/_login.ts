import { connectDB } from "@/lib/db/connect";
import { User, type IUser } from "@/models";
import { createSession, verifyPassword } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validations";
import { fail, getClientIp, ok, parseBody, rateLimit } from "@/lib/api";

/**
 * Shared login handler. `scope` decides which cookie is written and whether
 * only admin roles (or only customers) may sign in through this endpoint.
 */
export async function loginHandler(request: Request, scope: "customer" | "admin") {
  const limit = rateLimit(`login:${scope}:${getClientIp(request)}`, 8, 10 * 60 * 1000);
  if (!limit.allowed) {
    return fail(`Too many sign-in attempts. Try again in ${limit.retryAfter}s.`, 429);
  }

  const payload = await parseBody(request, loginSchema);
  await connectDB();

  const user = await User.findOne({ email: payload.email })
    .select("+passwordHash +tokenVersion")
    .lean<IUser & { passwordHash: string }>();

  // Constant-ish response regardless of which factor failed.
  if (!user) return fail("Invalid email or password.", 401);
  const valid = await verifyPassword(payload.password, user.passwordHash);
  if (!valid) return fail("Invalid email or password.", 401);
  if (!user.isActive) return fail("This account has been deactivated. Contact support.", 403);

  const isAdmin = user.role !== "customer";
  if (scope === "admin" && !isAdmin) return fail("Invalid email or password.", 401);
  if (scope === "customer" && isAdmin) {
    return fail("Admin accounts must sign in through the admin portal.", 403);
  }

  await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });

  await createSession({
    _id: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role,
    tokenVersion: (user as unknown as { tokenVersion?: number }).tokenVersion ?? 0,
  });

  return ok({
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    tokenVersion: (user as unknown as { tokenVersion?: number }).tokenVersion ?? 0,
  });
}
