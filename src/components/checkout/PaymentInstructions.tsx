"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { formatBDT } from "@/lib/utils";

export type ManualPaymentInfo = {
  method: "cod" | "bkash" | "nagad" | "bank" | "card";
  amount: number;
  orderNumber: string;
  bkash?: { enabled: boolean; number: string; accountType?: string; instructions?: string };
  nagad?: { enabled: boolean; number: string; accountType?: string; instructions?: string };
  bank?: {
    enabled: boolean;
    bankName?: string;
    accountName?: string;
    accountNumber?: string;
    branch?: string;
    routingNumber?: string;
    instructions?: string;
  };
};

/**
 * "How to pay" panel for the confirmation page — the Aarong-style step list, written for a
 * Bangladeshi shopper: bKash / Nagad "Send Money", then send the TrxID to WhatsApp.
 *
 * The numbers, account type and the owner's own instructions all come from Admin → Settings →
 * Payment, so nothing here is hardcoded and nothing goes stale. Only the chosen method is shown:
 * a COD order does not need bKash steps, and a bKash order does not need bank details.
 */
export function PaymentInstructions({ info }: { info: ManualPaymentInfo }) {
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      /* clipboard blocked — the number is still readable on screen */
    }
  };

  if (info.method === "cod" || info.method === "card") return null;

  const wallet = info.method === "bkash" ? info.bkash : info.method === "nagad" ? info.nagad : undefined;
  const brand = info.method === "bkash" ? "bKash" : "Nagad";

  const rows: { label: string; value: string }[] =
    info.method === "bank"
      ? [
          { label: "Bank", value: info.bank?.bankName ?? "" },
          { label: "Account name", value: info.bank?.accountName ?? "" },
          { label: "Account number", value: info.bank?.accountNumber ?? "" },
          { label: "Branch", value: info.bank?.branch ?? "" },
          { label: "Routing", value: info.bank?.routingNumber ?? "" },
        ].filter((row) => row.value)
      : wallet?.number
        ? [{ label: `${brand} (${wallet.accountType || "Personal"})`, value: wallet.number }]
        : [];

  const ready = rows.length > 0;

  return (
    <div className="mt-6 border border-ink/12 bg-white/60 p-5 text-left sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[9.5px] uppercase tracking-[0.3em] text-ink-soft">Complete your payment</p>
        <p className="font-serif text-[15px] text-[#191512]">{formatBDT(info.amount)}</p>
      </div>

      {!ready ? (
        <p className="mt-3 text-[12.5px] leading-relaxed text-ink-soft">
          We will call you with the {info.method === "bank" ? "bank" : brand} details for order{" "}
          <strong className="font-medium">{info.orderNumber}</strong>.
        </p>
      ) : (
        <>
          <ol className="mt-4 space-y-2.5 text-[12.5px] leading-relaxed text-ink-soft">
            <li className="flex gap-2.5">
              <span className="mt-[3px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-ink/25 text-[9px] text-ink">
                1
              </span>
              <span>
                {info.method === "bank" ? (
                  <>
                    Transfer <strong className="font-medium text-ink">{formatBDT(info.amount)}</strong> to
                    the account below, quoting order <strong className="font-medium text-ink">{info.orderNumber}</strong>.
                  </>
                ) : (
                  <>
                    Open {brand} → <strong className="font-medium text-ink">Send Money</strong> and send{" "}
                    <strong className="font-medium text-ink">{formatBDT(info.amount)}</strong> to the number
                    below.
                  </>
                )}
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-[3px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-ink/25 text-[9px] text-ink">
                2
              </span>
              <span>
                Send us the {info.method === "bank" ? "deposit slip or transfer reference" : "TrxID"} on
                WhatsApp, mentioning order{" "}
                <strong className="font-medium text-ink">{info.orderNumber}</strong>.
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-[3px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-ink/25 text-[9px] text-ink">
                3
              </span>
              <span>
                We verify and confirm on WhatsApp, then dispatch. Payment is only marked received after
                our team has checked it.
              </span>
            </li>
          </ol>

          <dl className="mt-4 divide-y divide-line/70 border-t border-line">
            {rows.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3 py-2">
                <dt className="text-[10.5px] uppercase tracking-[0.14em] text-muted">{row.label}</dt>
                <dd className="flex items-center gap-2 text-[13px] text-ink">
                  <span className="tabular-nums">{row.value}</span>
                  <button
                    type="button"
                    onClick={() => copy(row.value, row.label)}
                    aria-label={`Copy ${row.label}`}
                    className="p-1 text-ink-soft/60 transition-colors hover:text-ink"
                  >
                    {copied === row.label ? (
                      <Check size={12} strokeWidth={2} />
                    ) : (
                      <Copy size={12} strokeWidth={1.6} />
                    )}
                  </button>
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}

      {(wallet?.instructions || info.bank?.instructions) ? (
        <p className="mt-3 whitespace-pre-line text-[11.5px] leading-relaxed text-muted">
          {wallet?.instructions || info.bank?.instructions}
        </p>
      ) : null}
    </div>
  );
}
