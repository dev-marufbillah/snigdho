"use client";

import { useState } from "react";
import { ArrowUpRight, Loader2, Package, Search } from "lucide-react";
import { formatBDT, formatDate } from "@/lib/utils";
import { OrderTimeline } from "@/components/account/OrderTimeline";
import { Field, inputClass, Button } from "@/components/ui";

interface TrackedOrder {
  orderNumber: string;
  status: string;
  statusHistory: { status: string; note?: string; at: string }[];
  trackingCode: string;
  courier: { name: string; trackingCode: string; trackingUrl: string } | null;
  total: number;
  createdAt: string;
  items: { name: string; quantity: number; size: string; color: string }[];
  shippingAddress: { city: string; district: string; address: string };
  estimatedDelivery: string;
}

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const res = await fetch("/api/track-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, phone }),
      });
      const json = (await res.json()) as { ok: boolean; data?: TrackedOrder; error?: string };
      if (!json.ok || !json.data) throw new Error(json.error ?? "Order not found.");
      setOrder(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order not found.");
    } finally {
      setLoading(false);
    }
  }

  const cancelled = order ? ["cancelled", "returned"].includes(order.status) : false;

  return (
    <div className="container-x pb-24 pt-28 md:pt-36">
      <div className="mx-auto max-w-2xl">
        <header className="text-center">
          <p className="eyebrow text-brown">Order status</p>
          <h1 className="mt-2 font-serif text-[clamp(1.9rem,4.5vw,2.9rem)]">Track Your Order</h1>
          <p className="mt-3 text-sm text-muted">
            Enter your order number and the phone number used at checkout.
          </p>
        </header>

        <form onSubmit={submit} className="mt-8 grid gap-4 border border-line bg-white/50 p-6 sm:grid-cols-2">
          <Field label="Order number" htmlFor="orderNumber">
            <input
              id="orderNumber"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="SNG-XXXXXXXXXX"
              className={inputClass}
            />
          </Field>
          <Field label="Phone number" htmlFor="phone">
            <input
              id="phone"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              inputMode="tel"
              className={inputClass}
            />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={loading} className="w-full sm:w-auto">
              {loading ? <><Loader2 size={15} className="animate-spin" /> Searching…</> : <><Search size={15} /> Track Order</>}
            </Button>
            {error ? <p className="mt-3 text-[12px] text-red-700">{error}</p> : null}
          </div>
        </form>

        {order ? (
          <div className="mt-8 border border-line bg-white/60 p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
              <div>
                <p className="text-[10.5px] uppercase tracking-[0.18em] text-muted">Order</p>
                <p className="font-serif text-xl">{order.orderNumber}</p>
                <p className="mt-0.5 text-[11.5px] text-muted">Placed {formatDate(order.createdAt)}</p>
              </div>
              <div className="text-right">
                <p className="text-[10.5px] uppercase tracking-[0.18em] text-muted">Total</p>
                <p className="text-lg font-medium">{formatBDT(order.total)}</p>
                <p className="mt-0.5 text-[11px] capitalize text-brown">{order.status}</p>
              </div>
            </div>

            {cancelled ? (
              <p className="mt-4 bg-red-50 px-3 py-2 text-[12px] text-red-800">
                This order was {order.status}. Please contact support if you need help.
              </p>
            ) : (
              <OrderTimeline status={order.status} className="mt-6" />
            )}

            <p className="mt-4 flex items-center gap-2 text-[11.5px] text-muted">
              <Package size={13} /> {order.estimatedDelivery}
            </p>

            {order.courier ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-line bg-beige/40 px-3 py-2.5">
                <p className="text-[11.5px] text-ink-soft">
                  <span className="text-[10px] uppercase tracking-[0.14em] text-muted">Courier</span>{" "}
                  <span className="font-medium">{order.courier.name}</span>
                  {order.courier.trackingCode ? (
                    <>
                      {" · "}
                      <span className="text-muted">Consignment</span>{" "}
                      <span className="font-medium tracking-wide text-ink">{order.courier.trackingCode}</span>
                    </>
                  ) : null}
                </p>
                {order.courier.trackingUrl ? (
                  <a
                    href={order.courier.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[10.5px] uppercase tracking-[0.12em] text-brown hover:underline"
                  >
                    Track with {order.courier.name} <ArrowUpRight size={11} />
                  </a>
                ) : null}
              </div>
            ) : null}

            <ul className="mt-5 space-y-2 border-t border-line pt-4 text-[12.5px]">
              {order.items.map((item, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                  <span className="min-w-0 break-words">
                    {item.name}
                    <span className="ml-2 text-[11px] text-muted">
                      {[item.size, item.color].filter(Boolean).join(" · ")} × {item.quantity}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-line pt-3 text-[11.5px] text-muted">
              Delivering to {order.shippingAddress.address}, {order.shippingAddress.city},{" "}
              {order.shippingAddress.district}
            </p>
          </div>
        ) : null}

        <p className="mt-8 text-center text-[11.5px] text-muted">
          Cannot find your order number? Check your confirmation screen or contact us on WhatsApp.
        </p>
      </div>
    </div>
  );
}
