import { connectDB } from "@/lib/db/connect";
import { NewsletterSubscriber } from "@/models";
import { newsletterSchema } from "@/lib/validations";
import { fail, getClientIp, ok, parseBody, rateLimit, guard } from "@/lib/api";

export const POST = guard(async (request: Request) => {
  const limit = rateLimit(`newsletter:${getClientIp(request)}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) return fail("Too many requests. Please try again later.", 429);

  const { email } = await parseBody(request, newsletterSchema);
  await connectDB();

  await NewsletterSubscriber.updateOne(
    { email },
    { $set: { email, isActive: true } },
    { upsert: true },
  );
  return ok({ subscribed: true });
});
