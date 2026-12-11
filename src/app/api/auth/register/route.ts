import { connectDB } from "@/lib/db/connect";
import { User } from "@/models";
import { createSession, hashPassword } from "@/lib/auth/session";
import { registerSchema } from "@/lib/validations";
import {
  ApiValidationError,
  fail,
  getClientIp,
  guard,
  ok,
  parseBody,
  rateLimit,
} from "@/lib/api";

export const POST = guard(async (request: Request) => {
  try {
    const limit = rateLimit(`register:${getClientIp(request)}`, 5, 15 * 60 * 1000);
    if (!limit.allowed) return fail("Too many attempts. Please try again later.", 429);

    const payload = await parseBody(request, registerSchema);
    await connectDB();

    const existing = await User.findOne({ email: payload.email }).select("_id").lean();
    if (existing) return fail("An account with this email already exists.", 409);

    const user = await User.create({
      name: payload.name,
      email: payload.email,
      phone: payload.phone || undefined,
      passwordHash: await hashPassword(payload.password),
      role: "customer",
    });

    await createSession({
      _id: String(user._id),
      email: user.email,
      name: user.name,
      role: "customer",
      tokenVersion: (user as unknown as { tokenVersion?: number }).tokenVersion ?? 0,
    });

    return ok({ id: String(user._id), name: user.name, email: user.email }, { status: 201 });
  } catch (error) {
    if (error instanceof ApiValidationError) throw error; // handled by guard() as a 422
    console.error("[register]", error);
    const duplicate = error instanceof Error && error.message.includes("E11000");
    return fail(
      duplicate ? "An account with this email already exists." : "We could not create your account. Please try again.",
      duplicate ? 409 : 400,
    );
  }
});
