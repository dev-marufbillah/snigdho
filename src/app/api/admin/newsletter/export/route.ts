import { connectDB } from "@/lib/db/connect";
import { NewsletterSubscriber } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { fail, guard } from "@/lib/api";

/**
 * GET /api/admin/newsletter/export — CSV of all subscribers for Mailchimp/Resend import.
 * Server-side permission check; the file is generated here, never in the browser.
 */
export const GET = guard(async () => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "newsletter:read")) return fail("You do not have permission.", 403);

  await connectDB();
  const subscribers = await NewsletterSubscriber.find({})
    .select("email name isActive source createdAt")
    .sort({ createdAt: -1 })
    .lean<{ email: string; name?: string; isActive: boolean; source?: string; createdAt: Date }[]>();

  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const rows = [
    ["email", "name", "status", "source", "subscribed_at"].join(","),
    ...subscribers.map((subscriber) =>
      [
        escape(subscriber.email),
        escape(subscriber.name ?? ""),
        subscriber.isActive ? "subscribed" : "unsubscribed",
        escape(subscriber.source ?? "website"),
        new Date(subscriber.createdAt).toISOString(),
      ].join(","),
    ),
  ].join("\n");

  return new Response(rows, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="snigdho-subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
