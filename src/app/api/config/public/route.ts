import { ok, guard } from "@/lib/api";
import { env } from "@/lib/env";

/**
 * GET /api/config/public — non-secret integration status.
 *
 * The admin panel and the deployment checklist need to answer "is Cloudinary wired
 * yet?" without reading server env. Only booleans leave the server.
 */
export const dynamic = "force-dynamic";

export const GET = guard(async () => {
  return ok({
    storage: env.cloudinary.enabled ? "cloudinary" : "local",
    uploadsWillPersist: env.cloudinary.enabled,
    payments: env.payments.sslcommerzEnabled ? (env.payments.sandbox ? "sandbox" : "live") : "cod-only",
    email: env.email.enabled ? "configured" : "none",
    analytics: {
      ga4: Boolean(process.env.NEXT_PUBLIC_GA4_ID),
      metaPixel: Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID),
    },
  });
});
