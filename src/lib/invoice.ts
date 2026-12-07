import { formatBDT, formatDate } from "@/lib/utils";
import type { IOrder } from "@/models";

/**
 * Builds a self-contained, print-ready receipt (A4) from an order.
 *
 * It is deliberately plain HTML with inline CSS: the customer can open it in a new
 * tab and "Save as PDF" / print, and the admin panel reuses the same renderer, so
 * the two receipts can never drift apart.
 */
export function renderInvoiceHtml(order: IOrder, settings?: { storeName?: string; phone?: string; email?: string; address?: string }) {
  const storeName = settings?.storeName ?? "SNIGDHO FASHION";
  const rows = order.items
    .map(
      (item, index) => `
      <tr>
        <td class="num">${index + 1}</td>
        <td>
          <strong>${escapeHtml(item.name)}</strong>
          <div class="meta">${escapeHtml([item.size, item.color].filter(Boolean).join(" · "))}${
            item.sku ? ` · ${escapeHtml(item.sku)}` : ""
          }</div>
        </td>
        <td class="right">${formatBDT(item.price)}</td>
        <td class="num">${item.quantity}</td>
        <td class="right">${formatBDT(item.lineTotal)}</td>
      </tr>`,
    )
    .join("");

  const paymentLabel =
    order.paymentMethod === "cod"
      ? "Cash on Delivery"
      : order.paymentMethod === "bkash"
        ? "bKash"
        : order.paymentMethod === "nagad"
          ? "Nagad"
          : "Card / Bank";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Receipt ${escapeHtml(order.orderNumber)} — ${escapeHtml(storeName)}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 40px 28px; background: #f7f3ec; color: #1c1917;
    font-family: ui-sans-serif, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
  .sheet { max-width: 760px; margin: 0 auto; background: #fffdf9; border: 1px solid #e6ddce; padding: 40px; }
  header { display: flex; justify-content: space-between; gap: 24px; align-items: flex-start;
    border-bottom: 1px solid #e6ddce; padding-bottom: 22px; }
  .brand { font-family: Georgia, "Times New Roman", serif; font-size: 26px; letter-spacing: .18em; }
  .sub { margin-top: 6px; font-size: 10px; letter-spacing: .28em; text-transform: uppercase; color: #7a6a58; }
  .title { text-align: right; }
  .title h1 { margin: 0; font-family: Georgia, serif; font-size: 20px; font-weight: 400; }
  .title p { margin: 4px 0 0; font-size: 11px; color: #7a6a58; letter-spacing: .1em; text-transform: uppercase; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin: 26px 0; font-size: 12.5px; line-height: 1.7; }
  .grid h2 { margin: 0 0 6px; font-size: 9.5px; letter-spacing: .2em; text-transform: uppercase; color: #7a6a58; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  th { text-align: left; font-size: 9px; letter-spacing: .18em; text-transform: uppercase; color: #7a6a58;
    border-bottom: 1px solid #e6ddce; padding: 8px 6px; }
  td { padding: 11px 6px; border-bottom: 1px solid #f0e9dd; vertical-align: top; }
  .meta { color: #7a6a58; font-size: 11px; margin-top: 2px; }
  .num { width: 34px; color: #7a6a58; text-align: center; }
  .right { text-align: right; }
  .totals { margin-top: 18px; margin-left: auto; width: 280px; font-size: 12.5px; }
  .totals div { display: flex; justify-content: space-between; padding: 6px 0; }
  .totals .grand { border-top: 1px solid #1c1917; margin-top: 6px; padding-top: 10px;
    font-family: Georgia, serif; font-size: 16px; }
  footer { margin-top: 30px; border-top: 1px solid #e6ddce; padding-top: 16px; font-size: 10.5px;
    color: #7a6a58; line-height: 1.8; text-align: center; }
  .pill { display: inline-block; border: 1px solid #d8cbb8; padding: 2px 8px; font-size: 9.5px;
    letter-spacing: .12em; text-transform: uppercase; }
  /* Phones: a fixed 760px sheet with 40px gutters is wider than the screen, and the
     "order details" column ran off the right edge. Stack it, shrink the gutters and let
     long order numbers/addresses wrap. */
  @media (max-width: 640px) {
    body { padding: 14px 10px; }
    .sheet { padding: 20px 16px; }
    header { flex-direction: column; gap: 14px; }
    .brand { font-size: 21px; letter-spacing: .14em; }
    .title { text-align: left; }
    .title h1 { font-size: 17px; }
    .grid { grid-template-columns: 1fr; gap: 16px; margin: 18px 0; }
    .totals { width: 100%; margin-left: 0; }
    table { font-size: 11.5px; }
    th { font-size: 8px; letter-spacing: .12em; padding: 6px 3px; }
    td { padding: 9px 3px; }
    .num { width: 22px; }
    .meta { font-size: 10px; }
    footer { margin-top: 20px; }
  }
  /* Long values must never push the layout sideways. */
  .sheet, td, .grid > div { overflow-wrap: anywhere; word-break: break-word; }
  @media print {
    body { background: #fff; padding: 0; }
    .sheet { border: 0; padding: 24px; max-width: none; }
    @page { margin: 14mm; }
  }
</style>
</head>
<body>
  <div class="sheet">
    <header>
      <div>
        <div class="brand">${escapeHtml(storeName)}</div>
        <div class="sub">Dhaka · Bangladesh</div>
      </div>
      <div class="title">
        <h1>Order receipt</h1>
        <p>${escapeHtml(order.orderNumber)}</p>
      </div>
    </header>

    <div class="grid">
      <div>
        <h2>Delivered to</h2>
        ${escapeHtml(order.customer.name)}<br />
        ${escapeHtml(order.customer.phone)}<br />
        ${order.customer.email ? `${escapeHtml(order.customer.email)}<br />` : ""}
        ${escapeHtml(order.shippingAddress.address)}<br />
        ${escapeHtml([order.shippingAddress.area, order.shippingAddress.city, order.shippingAddress.district].filter(Boolean).join(", "))}
      </div>
      <div>
        <h2>Order details</h2>
        Placed: ${formatDate(order.createdAt)}<br />
        Status: <span class="pill">${order.status}</span><br />
        Payment: ${paymentLabel} · <span class="pill">${order.paymentStatus}</span><br />
        Tracking: ${escapeHtml(order.trackingCode)}
      </div>
    </div>

    <table>
      <thead>
        <tr><th class="num">#</th><th>Item</th><th class="right">Price</th><th class="num">Qty</th><th class="right">Total</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>

    <div class="totals">
      <div><span>Subtotal</span><span>${formatBDT(order.subtotal)}</span></div>
      ${order.discount > 0 ? `<div><span>Discount${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ""}</span><span>−${formatBDT(order.discount)}</span></div>` : ""}
      <div><span>Shipping</span><span>${order.shippingCharge > 0 ? formatBDT(order.shippingCharge) : "Free"}</span></div>
      <div class="grand"><span>Total</span><span>${formatBDT(order.total)}</span></div>
    </div>

    <footer>
      Thank you for shopping with ${escapeHtml(storeName)}.<br />
      ${settings?.phone ? `Call ${escapeHtml(settings.phone)}` : ""}${settings?.email ? ` · ${escapeHtml(settings.email)}` : ""}<br />
      This receipt was generated on ${formatDate(new Date())}.
    </footer>
  </div>
<script>
    // ?print=1 opens the print dialog immediately — the customer saves it as a PDF.
    if (new URLSearchParams(location.search).get("print") === "1") {
      window.addEventListener("load", function () { setTimeout(function () { window.print(); }, 350); });
    }
  </script>
</body>
</html>`;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
