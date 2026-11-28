import { destroySession } from "@/lib/auth/session";
import { ok, guard } from "@/lib/api";

export const POST = guard(async (request: Request) => {
  const scope = new URL(request.url).searchParams.get("scope") === "admin" ? "admin" : "customer";
  await destroySession(scope);
  return ok({ signedOut: true });
});
