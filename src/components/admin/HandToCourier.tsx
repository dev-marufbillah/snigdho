"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, ExternalLink, Loader2, Truck } from "lucide-react";
import { Panel, adminInput } from "@/components/admin/ui";

export type HandOverCourier = {
  _id: string;
  name: string;
  deliveryCharge: number;
  logo?: string;
};

export type CurrentCourier = {
  name: string;
  trackingCode: string;
  trackingUrl: string;
  handedAt: string;
} | null;

/**
 * One-click hand-over panel on the admin order screen.
 *
 * Every active partner is a button: press it and the parcel is booked (tracking code auto-generated
 * from the order number unless the admin types one). Nothing is two-step, nothing needs a page reload.
 */
export function HandToCourier({
  orderId,
  couriers,
  current,
}: {
  orderId: string;
  couriers: HandOverCourier[];
  current: CurrentCourier;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);

  async function handOver(courier: HandOverCourier) {
    setBusy(courier._id);
    setError("");
    setDone(null);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/courier`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ partner: courier._id, trackingCode: code }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error?.message || payload?.message || "Could not hand the parcel over.");
      setDone(courier._id);
      setCode("");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Panel title="Courier">
      {current ? (
        <div className="mb-3 border border-line bg-beige/50 px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">With</p>
          <p className="text-[13px] font-medium">{current.name}</p>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Tracking <span className="font-medium tracking-wide text-ink">{current.trackingCode}</span>
            {" · "}
            {current.handedAt}
          </p>
          {current.trackingUrl ? (
            <a
              href={current.trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.12em] text-brown hover:underline"
            >
              Track parcel <ExternalLink size={11} />
            </a>
          ) : null}
        </div>
      ) : null}

      {couriers.length === 0 ? (
        <p className="text-[12px] leading-relaxed text-ink-soft">
          No courier saved yet.{" "}
          <Link href="/admin/couriers" className="text-brown underline">
            Add your first partner
          </Link>{" "}
          — Steadfast, Pathao, Sundarban, RedX or your own rider — and it appears here as a one-click button.
        </p>
      ) : (
        <>
          <label className="mb-2 block">
            <span className="mb-1 block text-[10px] uppercase tracking-[0.14em] text-muted">
              Tracking code <span className="normal-case tracking-normal">(optional)</span>
            </span>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="Leave blank to auto-generate"
              className={adminInput}
            />
          </label>
          <p className="mb-2 text-[10.5px] leading-relaxed text-muted">
            {current ? "Pressing another partner re-books this parcel with them." : "One click books the parcel and moves the order to shipped."}
          </p>
          <div className="grid gap-2">
            {couriers.map((courier) => {
              const active = busy === courier._id;
              const finished = done === courier._id;
              return (
                <button
                  key={courier._id}
                  type="button"
                  onClick={() => handOver(courier)}
                  disabled={busy !== null}
                  className="flex items-center justify-between gap-2 border border-line bg-white px-3 py-2 text-left text-[12px] transition-colors hover:border-ink disabled:opacity-60"
                >
                  <span className="flex items-center gap-2">
                    <Truck size={13} className="text-brown" />
                    <span className="font-medium">{courier.name}</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.12em] text-muted">
                    {finished ? <Check size={13} className="text-emerald-600" /> : null}
                    {active ? <Loader2 size={13} className="animate-spin" /> : null}
                    {active ? "Sending" : finished ? "Sent" : `৳${courier.deliveryCharge}`}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {error ? <p className="mt-2 text-[11.5px] text-red-600">{error}</p> : null}
    </Panel>
  );
}
