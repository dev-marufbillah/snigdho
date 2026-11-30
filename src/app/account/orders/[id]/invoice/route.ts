import { connectDB } from "@/lib/db/connect";
import { Order, type IOrder } from "@/models";
import { getCurrentAdmin, getCustomerSession } from "@/lib/auth/session";
import { buildOrderInvoicePdf, invoiceAvailable, invoiceFilename } from "@/lib/invoicePdf";
import { getCachedSiteSettings } from "@/services/settings";

type Params = { params: Promise<{ id: string }> };

/**
 * GET /account/orders/[id]/invoice — the real PDF invoice.
 *
 * Available once the order is **delivered**: before that the totals can still change
 * (courier charge, a cancelled line) and a document headed "Invoice" would be a
 * promise the shop has not kept yet. Until then the account shows the printable
 * receipt instead.
 *
 * Owner or signed-in admin only; the response is never cached.
 */
export async function GET(_request: Request, context: Params) {
  const { id } = await context.params;
  await connectDB();

  const order = await Order.findById(id).lean<IOrder>();
  if (!order) return new Response("Order not found", { status: 404 });

  const [session, admin] = await Promise.all([getCustomerSession(), getCurrentAdmin()]);
  const isOwner = Boolean(session && order.user && String(order.user) === session.sub);
  if (!isOwner && !admin) {
    return new Response("You are not allowed to download this invoice.", { status: 403 });
  }

  if (!invoiceAvailable(order) && !admin) {
    return new Response(
      `Your invoice becomes available once the order is delivered. This order is currently "${order.status}".`,
      { status: 409, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  }

  let settings: { storeName?: string; phone?: string; email?: string; address?: string } = {};
  try {
    const site = await getCachedSiteSettings();
    settings = {
      storeName: site.siteName,
      phone: site.phone,
      email: site.contactEmail,
      address: site.address,
    };
  } catch {
    /* fall back to built-in branding */
  }

  const pdf = buildOrderInvoicePdf(order, settings);

  return new Response(new Blob([new Uint8Array(pdf)], { type: "application/pdf" }), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${invoiceFilename(order)}"`,
      "Content-Length": String(pdf.byteLength),
      "Cache-Control": "private, no-store",
    },
  });
}
