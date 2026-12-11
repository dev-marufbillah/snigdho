import { destroySession, getAdminSession, getCustomerSession, revokeUserSessions } from "@/lib/auth/session";
import { ok, guard } from "@/lib/api";

export const POST = guard(async (request: Request) => {
  const scope = new URL(request.url).searchParams.get("scope") === "admin" ? "admin" : "customer";

  /*
   * Clearing the cookie is not enough on its own — a copy of that cookie would still verify. The
   * session is invalidated server-side first, then both cookies are dropped (admin sign-out also
   * ends the storefront session it created, so nothing is left half-signed-in).
   */
  const session =
    scope === "admin"
      ? (await getAdminSession()) ?? (await getCustomerSession())
      : await getCustomerSession();
  if (session) {
    try {
      await revokeUserSessions(session.sub);
    } catch (error) {
      console.error("[logout] could not revoke sessions:", error);
    }
  }
  await destroySession(scope);
  if (scope === "admin") await destroySession("customer");
  return ok({ signedOut: true });
});
