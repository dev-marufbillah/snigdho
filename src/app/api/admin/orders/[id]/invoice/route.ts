import { guard } from "@/lib/api";
import { connectDB } from "@/lib/db/connect";
import { Order, type IOrder } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { getSiteSettings } from "@/services/settings";
import { formatBDT, formatDate } from "@/lib/utils";

type Params = { params: Promise<{ id: string }> };

/**
 * GET /api/admin/orders/[id]/invoice
 * Printable HTML invoice — open in a new tab and print / save as PDF.
 */
export const GET = guard(async (request: Request, context: Params) => {
  const admin = await getCurrentAdmin();
  if (!admin) return new Response("Unauthorized", { status: 401 });
  if (!hasPermission(admin.role, "orders:read")) return new Response("Forbidden", { status: 403 });

  await connectDB();
  const { id } = await context.params;
  const [order, settings] = await Promise.all([
    Order.findById(id).lean<IOrder>(),
    getSiteSettings(),
  ]);
  if (!order) return new Response("Order not found", { status: 404 });

  /*
   * `?download=1` prints the same sheet straight to a PDF via the browser's own print engine
   * (window.print() on load, "Save as PDF" preselected) — the owner asked to be able to print a
   * packing slip from the orders list without a detour through a new tab and a dialog.
   */
  const download = new URL(request.url).searchParams.get("download") === "1";

  const rows = order.items
    .map(
      (item) => `<tr>
        <td>${escapeHtml(item.name)}<div class="muted">${escapeHtml([item.size, item.color].filter(Boolean).join(" · "))} · ${escapeHtml(item.sku)}</div></td>
        <td class="num">${item.quantity}</td>
        <td class="num">${formatBDT(item.price)}</td>
        <td class="num">${formatBDT(item.lineTotal)}</td>
      </tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<title>Invoice ${escapeHtml(order.orderNumber)} — ${escapeHtml(settings.siteName)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; color: #1c1917; margin: 0; padding: 48px; background: #f4efe7; }
  .sheet { max-width: 760px; margin: 0 auto; background: #fff; padding: 48px; border: 1px solid #ddd3c4; }
  h1 { font-family: Georgia, serif; font-size: 26px; letter-spacing: .18em; margin: 0; }
  .brand { text-align: center; margin-bottom: 28px; }
  .brand small { display:block; letter-spacing:.34em; font-size:9px; color:#7a6f66; margin-top:6px; }
  .meta { display: flex; justify-content: space-between; gap: 24px; border-top: 1px solid #ddd3c4; border-bottom: 1px solid #ddd3c4; padding: 18px 0; margin-bottom: 26px; font-size: 12.5px; }
  .meta h2 { font-size: 10px; text-transform: uppercase; letter-spacing: .18em; color:#7a6f66; margin: 0 0 6px; font-family: inherit; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { text-align: left; font-size: 9.5px; text-transform: uppercase; letter-spacing: .16em; color:#7a6f66; border-bottom: 1px solid #ddd3c4; padding: 8px 0; }
  td { padding: 12px 0; border-bottom: 1px solid #eee7db; vertical-align: top; }
  .num { text-align: right; white-space: nowrap; }
  .muted { color:#7a6f66; font-size: 11px; margin-top: 2px; }
  .totals { margin-top: 22px; margin-left: auto; width: 260px; font-size: 13px; }
  .totals div { display: flex; justify-content: space-between; padding: 6px 0; }
  .totals .grand { border-top: 1px solid #1c1917; margin-top: 8px; padding-top: 10px; font-weight: 600; font-size: 15px; }
  .foot { margin-top: 34px; font-size: 11px; color:#7a6f66; text-align: center; }
  @media print { body { background: #fff; padding: 0; } .sheet { border: 0; padding: 0; } .noprint { display: none; } }
</style></head>
<body><div class="sheet">
  <div class="brand"><h1>${escapeHtml(settings.siteName)}</h1><small>INVOICE</small></div>
  <div class="meta">
    <div>
      <h2>Invoice</h2>
      <div><strong>${escapeHtml(order.orderNumber)}</strong></div>
      <div>${formatDate(order.createdAt)}</div>
      <div>Payment: ${order.paymentMethod.toUpperCase()} · ${order.paymentStatus}</div>
      ${order.courier?.name ? `<div>Courier: <strong>${escapeHtml(order.courier.name)}</strong>${order.courier.trackingCode ? ` · ${escapeHtml(order.courier.trackingCode)}` : ""}</div>` : ""}
    </div>
    <div>
      <h2>Deliver to</h2>
      <div><strong>${escapeHtml(order.customer.name)}</strong></div>
      <div>${escapeHtml(order.customer.phone)}</div>
      <div>${escapeHtml(order.shippingAddress.address)}</div>
      <div>${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(order.shippingAddress.district)}</div>
    </div>
  </div>
  <table><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Total</th></tr></thead>
  <tbody>${rows}</tbody></table>
  <div class="totals">
    <div><span>Subtotal</span><span>${formatBDT(order.subtotal)}</span></div>
    ${order.discount ? `<div><span>Discount${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ""}</span><span>−${formatBDT(order.discount)}</span></div>` : ""}
    <div><span>Delivery</span><span>${formatBDT(order.shippingCharge)}</span></div>
    <div class="grand"><span>Total</span><span>${formatBDT(order.total)}</span></div>
  </div>
  ${download ? '<script>window.addEventListener("load",function(){setTimeout(function(){window.print();},250);});</script>' : ""}
  <div class="foot">${escapeHtml(settings.siteName)} · ${escapeHtml(settings.phone)} · ${escapeHtml(settings.contactEmail)}<br/>Thank you for shopping with us.</div>
</div></body></html>`;

  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
});

function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
