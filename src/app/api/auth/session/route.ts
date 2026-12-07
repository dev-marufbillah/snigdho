import { ok, guard } from "@/lib/api";
import { getAdminSession, getCustomerSession } from "@/lib/auth/session";
import { unreadNotificationCount } from "@/services/notifications";

/**
 * GET /api/auth/session — what the static storefront shell needs to personalise
 * itself after paint: whether the visitor is signed in, their display name and the
 * unread notification badge. Signed cookies are read server-side; nothing sensitive
 * is returned.
 */
export const dynamic = "force-dynamic";

export const GET = guard(async () => {
  const session = await getCustomerSession();
  if (!session) return ok({ signedIn: false, name: null, role: null, unread: 0 });

  let unread = 0;
  try {
    unread = await unreadNotificationCount(session.sub);
  } catch {
    unread = 0;
  }

  /*
   * `role` is what lets the header show the admin shortcut. Staff never browse the shop with the
   * customer cookie alone — `createSession` gives admins a storefront session too, carrying their
   * real admin role — so a truthful role here is enough, and it is re-checked server-side by
   * /admin/(protected)/layout.tsx before anything privileged renders.
   */
  const adminSession = session.role !== "customer" ? session : await getAdminSession();
  const role = adminSession && adminSession.role !== "customer" ? adminSession.role : "customer";

  return ok({ signedIn: true, name: session.viewerName ?? session.name, role, unread });
});
