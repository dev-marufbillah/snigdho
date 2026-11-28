import { connectDB } from "@/lib/db/connect";
import { Order, type IOrder } from "@/models";
import { getCustomerSession, getCurrentAdmin } from "@/lib/auth/session";
import { renderInvoiceHtml } from "@/lib/invoice";
import { getCachedSiteSettings } from "@/services/settings";

type Params = { params: Promise<{ id: string }> };

/**
 * GET /account/orders/[id]/receipt — the customer's own receipt.
 * Owners and signed-in admins only; everyone else gets a 403/404.
 */
export async function GET(_request: Request, context: Params) {
  const { id } = await context.params;
  await connectDB();

  const order = await Order.findById(id).lean<IOrder>();
  if (!order) return new Response("Order not found", { status: 404 });

  const [session, admin] = await Promise.all([getCustomerSession(), getCurrentAdmin()]);
  const isOwner = session && order.user && String(order.user) === session.sub;
  if (!isOwner && !admin) {
    return new Response("You are not allowed to view this receipt.", { status: 403 });
  }

  let settings: { storeName?: string; phone?: string; email?: string } = {};
  try {
    const site = await getCachedSiteSettings();
    settings = { storeName: site.siteName, phone: site.phone, email: site.contactEmail };
  } catch {
    /* fall back to built-in branding */
  }

  return new Response(renderInvoiceHtml(order, settings), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
    },
  });
}
