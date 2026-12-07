import { formatBDT, formatDate } from "@/lib/utils";
import { buildInvoicePdf, type PdfInvoiceInput } from "@/lib/pdf/simplePdf";
import type { IOrder } from "@/models";

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending confirmation",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};

const PAYMENT_LABEL: Record<string, string> = {
  cod: "Cash on Delivery",
  bkash: "bKash",
  nagad: "Nagad",
  card: "Card / Bank",
};

const PAYMENT_STATE: Record<string, string> = {
  unpaid: "Unpaid",
  paid: "Paid",
  refunded: "Refunded",
};

export interface InvoiceSettings {
  storeName?: string;
  phone?: string;
  email?: string;
  address?: string;
}

/** True once the order has actually been delivered — gate for the invoice download. */
export function invoiceAvailable(order: Pick<IOrder, "status">): boolean {
  return order.status === "delivered";
}

/**
 * Real, downloadable A4 PDF invoice for a delivered order.
 *
 * Uses the hand-rolled writer in `lib/pdf/simplePdf.ts` so the estimate stays small
 * enough for a serverless function — see the note in that file for why not pdfkit.
 */
export function buildOrderInvoicePdf(order: IOrder, settings?: InvoiceSettings): Uint8Array {
  const storeName = settings?.storeName ?? "SNIGDHO FASHION";
  const paid = order.paymentStatus === "paid";

  const meta: PdfInvoiceInput["meta"] = [
    { label: "Order", value: order.orderNumber },
    { label: "Placed", value: formatDate(order.createdAt) },
    { label: "Status", value: STATUS_LABEL[order.status] ?? order.status },
    { label: "Payment", value: PAYMENT_LABEL[order.paymentMethod] ?? order.paymentMethod },
    { label: "Payment state", value: PAYMENT_STATE[order.paymentStatus] ?? order.paymentStatus },
    { label: "Tracking ref", value: order.trackingCode },
  ];

  if (order.status === "delivered") {
    const deliveredAt = [...order.statusHistory].reverse().find((event) => event.status === "delivered")?.at;
    if (deliveredAt) meta.push({ label: "Delivered", value: formatDate(deliveredAt) });
  }

  const rows = order.items.map((item, index) => ({
    no: String(index + 1),
    item: `${item.name}${[item.size, item.color].filter(Boolean).length ? ` (${[item.size, item.color].filter(Boolean).join(", ")})` : ""}`,
    sku: item.sku ?? "",
    qty: String(item.quantity),
    price: formatBDT(item.price),
    total: formatBDT(item.lineTotal),
  }));

  const totals: PdfInvoiceInput["totals"] = [
    { label: "Subtotal", value: formatBDT(order.subtotal) },
  ];
  if (order.discount > 0) {
    totals.push({
      label: `Discount${order.couponCode ? ` (${order.couponCode})` : ""}`,
      value: `-${formatBDT(order.discount)}`,
    });
  }
  totals.push({ label: "Delivery", value: order.shippingCharge > 0 ? formatBDT(order.shippingCharge) : "Free" });
  totals.push({ label: "Total", value: formatBDT(order.total), strong: true });
  // Always print what changed hands / is owed — never a bare 0 for an unpaid order.
  totals.push({
    label: paid ? "Paid" : "Due on delivery",
    value: formatBDT(order.total),
  });

  const footer = [
    `Thank you for shopping with ${storeName}.`,
    // The PDF font is Latin-1, so use a plain hyphen separator rather than "·".
    [settings?.phone ? `Call ${settings.phone}` : "", settings?.email ?? ""].filter(Boolean).join("  |  "),
    "This invoice is generated from your order on snigdho and is valid without a signature.",
  ].filter(Boolean);

  return buildInvoicePdf({
    storeName,
    storeLines: [
      settings?.address ?? "Dhaka, Bangladesh",
      settings?.phone ?? "",
      settings?.email ?? "",
    ].filter(Boolean),
    title: "Invoice",
    reference: order.orderNumber,
    meta,
    billTo: [
      order.customer.name,
      order.customer.phone,
      order.customer.email ?? "",
      order.shippingAddress.address,
      [order.shippingAddress.area, order.shippingAddress.city, order.shippingAddress.district]
        .filter(Boolean)
        .join(", "),
    ].filter(Boolean),
    columns: [
      { key: "no", label: "#", width: 22, align: "center" },
      { key: "item", label: "Item", width: 190 },
      { key: "sku", label: "SKU", width: 62 },
      { key: "qty", label: "Qty", width: 30, align: "center" },
      { key: "price", label: "Price", width: 60, align: "right" },
      { key: "total", label: "Total", width: 66, align: "right" },
    ],
    rows,
    totals,
    footer,
  });
}

/** Filename customers keep on disk: SNIGDHO-SNG-1234567890-invoice.pdf */
export function invoiceFilename(order: Pick<IOrder, "orderNumber">): string {
  return `SNIGDHO-${order.orderNumber}-invoice.pdf`;
}
