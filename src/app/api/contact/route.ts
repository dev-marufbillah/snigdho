import { z } from "zod";
import { fail, getClientIp, ok, parseBody, rateLimit, guard } from "@/lib/api";
import { receiveContactMessage } from "@/services/contact";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z.string().trim().max(32).optional().or(z.literal("")),
  subject: z.string().trim().min(2, "Enter a subject").max(200),
  message: z.string().trim().min(10, "Please write a little more").max(4000),
});

/**
 * Contact enquiries.
 *
 * Before this only saved to Mongo and returned 201 — the visitor was told "message
 * received" but the shop was never notified, so the form effectively did nothing.
 * Now it stores the message, emails the shop (with reply-to set to the customer) and
 * sends the customer an acknowledgement. See `services/contact.ts`.
 */
export const POST = guard(async (request: Request) => {
  const limit = rateLimit(`contact:${getClientIp(request)}`, 5, 30 * 60 * 1000);
  if (!limit.allowed) return fail("Too many messages. Please try again later.", 429);

  const payload = await parseBody(request, schema);
  const result = await receiveContactMessage({
    name: payload.name,
    email: payload.email,
    phone: payload.phone || undefined,
    subject: payload.subject,
    message: payload.message,
  });

  return ok({ received: true, id: result.id, delivery: result.delivery }, { status: 201 });
});
