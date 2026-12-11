import crypto from "crypto";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/models";
import { hashPassword, revokeUserSessions } from "@/lib/auth/session";
import { resetPasswordSchema } from "@/lib/validations";
import { fail, ok, parseBody, guard } from "@/lib/api";

export const POST = guard(async (request: Request) => {
  const payload = await parseBody(request, resetPasswordSchema);
  await connectDB();

  const tokenHash = crypto.createHash("sha256").update(payload.token).digest("hex");
  const user = await User.findOne({
    resetTokenHash: tokenHash,
    resetTokenExpiresAt: { $gt: new Date() },
  }).select("+resetTokenHash +resetTokenExpiresAt");

  if (!user) return fail("This reset link is invalid or has expired.", 400);

  user.passwordHash = await hashPassword(payload.password);
  user.resetTokenHash = undefined;
  user.resetTokenExpiresAt = undefined;
  await user.save();

  /* Every existing session (including one an attacker may hold) dies with the old password. */
  await revokeUserSessions(String(user._id));

  return ok({ reset: true });
});
