import { z } from "zod";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { fail, guard, ok, parseBody } from "@/lib/api";
import { replyToContactMessage } from "@/services/contact";

const schema = z.object({ reply: z.string().trim().min(5, "Write a reply").max(8000) });

/**
 * POST — email the reply to the customer and log it on the thread.
 * The customer's address is the `to`; our inbox is the `reply-to`, so a further
 * exchange lands back in the same conversation.
 */
export const POST = guard(async (request: Request, context: { params: Promise<{ id: string }> }) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "messages:write")) return fail("You do not have permission.", 403);

  const { id } = await context.params;
  const { reply } = await parseBody(request, schema);
  const result = await replyToContactMessage(id, reply);
  if (!result.ok) return fail(result.error, 400);
  return ok({ sent: true });
});
