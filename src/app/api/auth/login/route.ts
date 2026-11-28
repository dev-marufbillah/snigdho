import { guard } from "@/lib/api";
import { loginHandler } from "@/app/api/auth/_login";

export const POST = guard(async (request: Request) => {
  return loginHandler(request, "customer");
});
