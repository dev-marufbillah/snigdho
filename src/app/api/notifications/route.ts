import { getCustomerSession } from "@/lib/auth/session";
import { getNotifications, unreadNotificationCount } from "@/services/notifications";
import { fail, ok, guard } from "@/lib/api";
import { connectDB } from "@/lib/db/connect";
import { Notification } from "@/models";

/** GET /api/notifications — the signed-in customer's inbox. */
export const GET = guard(async () => {
  const session = await getCustomerSession();
  if (!session) return fail("You need to sign in.", 401);
  const [items, unread] = await Promise.all([
    getNotifications(session.sub),
    unreadNotificationCount(session.sub),
  ]);
  return ok({ items, unread });
});

/**
 * PATCH /api/notifications — mark one ({ id }) or all (empty) as read.
 * DELETE /api/notifications — clear the inbox.
 */
export const PATCH = guard(async (request: Request) => {
  const session = await getCustomerSession();
  if (!session) return fail("You need to sign in.", 401);

  let id: string | undefined;
  try {
    const body = (await request.json()) as { id?: string };
    id = body?.id;
  } catch {
    id = undefined;
  }

  await connectDB();
  const filter = id ? { _id: id, user: session.sub } : { user: session.sub, readAt: null };
  const result = await Notification.updateMany(filter, { $set: { readAt: new Date() } });
  return ok({ updated: result.modifiedCount });
});

export const DELETE = guard(async () => {
  const session = await getCustomerSession();
  if (!session) return fail("You need to sign in.", 401);
  await connectDB();
  await Notification.deleteMany({ user: session.sub });
  return ok({ cleared: true });
});
