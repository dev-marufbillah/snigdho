"use client";

import { Download, Printer } from "lucide-react";

/**
 * Receipt controls on a customer order. The receipt itself is a standalone printable
 * page, so "download" simply opens it with `?download=1`, which triggers the print
 * dialog — from there it saves as a PDF with no extra dependency on the server.
 */
export function ReceiptActions({ orderId, orderNumber }: { orderId: string; orderNumber: string }) {
  const href = `/account/orders/${orderId}/receipt`;

  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={`${href}?print=1`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex h-9 items-center gap-1.5 border border-line px-3 text-[10.5px] uppercase tracking-[0.12em] text-ink-soft transition-colors hover:border-ink hover:text-ink"
      >
        <Download size={12} strokeWidth={1.6} /> Download receipt
      </a>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="inline-flex h-9 items-center gap-1.5 border border-line px-3 text-[10.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:border-ink hover:text-ink"
      >
        <Printer size={12} strokeWidth={1.6} /> View {orderNumber}
      </a>
    </div>
  );
}
