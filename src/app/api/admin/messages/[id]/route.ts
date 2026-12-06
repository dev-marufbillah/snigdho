import { z } from "zod";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { fail, guard, ok, parseBody } from "@/lib/api";
import { deleteContactMessage, markContactMessage } from "@/services/contact";

const patchSchema = z.object({
  status: z.enum(["new", "read", "replied", "closed"]),
});

/** PATCH — move a message between new / read / replied / closed. */
export const PATCH = guard(async (request: Request, context: { params: Promise<{ id: string }> }) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "messages:write")) return fail("You do not have permission.", 403);

  const { id } = await context.params;
  const { status } = await parseBody(request, patchSchema);
  await markContactMessage(id, status);
  return ok({ updated: true });
});

/** DELETE — remove a handled enquiry. */
export const DELETE = guard(async (_request: Request, context: { params: Promise<{ id: string }> }) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "messages:write")) return fail("You do not have permission.", 403);

  const { id } = await context.params;
  await deleteContactMessage(id);
  return ok({ deleted: true });
});
