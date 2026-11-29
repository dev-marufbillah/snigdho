import crypto from "crypto";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/models";
import { forgotPasswordSchema } from "@/lib/validations";
import { fail, getClientIp, ok, parseBody, rateLimit, guard } from "@/lib/api";
import { env } from "@/lib/env";
import { emailConfigured, passwordResetEmail, sendEmail } from "@/lib/email";

export const POST = guard(async (request: Request) => {
  const limit = rateLimit(`forgot:${getClientIp(request)}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) return fail("Too many requests. Please try again later.", 429);

  const { email } = await parseBody(request, forgotPasswordSchema);
  await connectDB();

  const user = await User.findOne({ email, role: "customer" });
  // Always answer the same way so accounts cannot be enumerated.
  if (!user) {
    return ok({ sent: true, message: "If an account exists, a reset link has been sent." });
  }

  const token = crypto.randomBytes(32).toString("hex");
  user.resetTokenHash = crypto.createHash("sha256").update(token).digest("hex");
  user.resetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  const resetUrl = `${env.appUrl}/reset-password?token=${token}`;

  /* ── Email delivery ──
   * Real delivery when RESEND_API_KEY or SMTP_* is configured. Without a provider
   * the link is logged for the operator rather than pretending an email was sent.
   */
  if (emailConfigured()) {
    const template = passwordResetEmail(resetUrl);
    const result = await sendEmail({ to: email, subject: template.subject, html: template.html });
    if (!result.sent) {
      console.error(`[password-reset] delivery failed via ${result.provider}: ${result.error ?? "unknown"}`);
      console.log(`[password-reset] ${email} -> ${resetUrl}`);
    }
  } else {
    console.log(`[password-reset] ${email} -> ${resetUrl}`);
  }

  return ok({
    sent: true,
    message: "If an account exists, a reset link has been sent.",
    // Exposed only outside production to make local testing possible.
    devResetUrl: env.isProd ? undefined : resetUrl,
  });
});
