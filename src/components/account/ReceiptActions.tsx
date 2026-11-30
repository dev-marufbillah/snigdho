"use client";

import { Download, FileText, Lock, Printer } from "lucide-react";

/**
 * Receipt / invoice controls on a customer order.
 *
 * - Before delivery the order has a printable *receipt* (provisional totals).
 * - After delivery the customer gets the real **invoice PDF**, downloadable straight
 *   from this page — no email needed, no print dialog.
 */
export function ReceiptActions({
  orderId,
  orderNumber,
  itemCount,
  totalLabel,
  invoiceAvailable,
  orderStatus,
}: {
  orderId: string;
  orderNumber: string;
  itemCount: number;
  totalLabel: string;
  invoiceAvailable: boolean;
  orderStatus: string;
}) {
  const base = `/account/orders/${orderId}`;

  if (invoiceAvailable) {
    return (
      <div>
        <a
          href={`${base}/invoice`}
          download
          className="inline-flex h-10 w-full items-center justify-center gap-2 bg-ink px-4 text-[11px] uppercase tracking-[0.14em] text-ivory transition-opacity hover:opacity-90"
        >
          <Download size={13} strokeWidth={1.6} />
          Download invoice (PDF)
        </a>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <a
            href={`${base}/receipt`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center justify-center gap-1.5 border border-line px-2 text-[10px] uppercase tracking-[0.1em] text-muted transition-colors hover:border-ink hover:text-ink"
          >
            <Printer size={12} strokeWidth={1.6} /> Print
          </a>
          <a
            href={`${base}/receipt`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center justify-center gap-1.5 border border-line px-2 text-[10px] uppercase tracking-[0.1em] text-muted transition-colors hover:border-ink hover:text-ink"
          >
            <FileText size={12} strokeWidth={1.6} /> View
          </a>
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
          Invoice <strong className="font-medium text-ink-soft">{orderNumber}</strong> · {itemCount}{" "}
          {itemCount === 1 ? "item" : "items"} · {totalLabel}. Saved to your device as a PDF.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 border border-dashed border-line bg-beige/40 px-3 py-2.5">
        <Lock size={12} strokeWidth={1.6} className="shrink-0 text-muted" />
        <p className="text-[10.5px] leading-relaxed text-ink-soft">
          Your <strong className="font-medium">invoice</strong> unlocks the moment this order is
          marked <strong className="font-medium">delivered</strong>
          {orderStatus ? ` (now: ${orderStatus})` : ""}. You will get a notification here, and the
          PDF appears in this spot — no need to ask.
        </p>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <a
          href={`${base}/receipt?print=1`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center gap-1.5 border border-line px-3 text-[10.5px] uppercase tracking-[0.12em] text-ink-soft transition-colors hover:border-ink hover:text-ink"
        >
          <Printer size={12} strokeWidth={1.6} /> Print receipt
        </a>
        <a
          href={`${base}/receipt`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center gap-1.5 border border-line px-3 text-[10.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:border-ink hover:text-ink"
        >
          <FileText size={12} strokeWidth={1.6} /> View receipt
        </a>
      </div>
    </div>
  );
}
