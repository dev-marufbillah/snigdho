import { connectDB } from "@/lib/db/connect";
import { Product, SiteSettings } from "@/models";
import { fail, ok, guard } from "@/lib/api";
import { emailConfigured, lowStockEmail, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

/**
 * GET /api/cron/low-stock
 *
 * Emails the operator a restock list once a day. Intended for a Vercel Cron
 * (`vercel.json`: `0 3 * * *`). Protected by `CRON_SECRET` when one is set —
 * Vercel Cron sends it as `Authorization: Bearer <secret>`, so no other caller
 * can trigger the mail.
 */
export const GET = guard(async (request: Request) => {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const header = request.headers.get("authorization") ?? "";
    if (header !== `Bearer ${secret}`) return fail("Not authorised.", 401);
  }

  if (!emailConfigured()) {
    return ok({ sent: false, reason: "No email provider configured", items: 0 });
  }

  await connectDB();
  const settings = await SiteSettings.findOne({ key: "site" }).lean<{ store?: { lowStockThreshold?: number } }>();
  const threshold = settings?.store?.lowStockThreshold ?? 5;

  const products = await Product.find({ status: "published", isActive: true })
    .select("name stock lowStockThreshold")
    .lean<{ name: string; stock: number; lowStockThreshold?: number }[]>();

  const low = products
    .filter((p) => p.stock <= (p.lowStockThreshold ?? threshold))
    .sort((a, b) => a.stock - b.stock)
    .map((p) => ({ name: p.name, stock: p.stock, threshold: p.lowStockThreshold ?? threshold }));

  if (!low.length) return ok({ sent: false, reason: "Everything is above its threshold", items: 0 });

  const mail = lowStockEmail({ items: low });
  const result = await sendEmail({ to: env.email.adminTo, subject: mail.subject, html: mail.html });
  return ok({ sent: result.sent, provider: result.provider, items: low.length, error: result.error });
});
