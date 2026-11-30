import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { getCurrentUser } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/connect";
import { Order, type IOrder } from "@/models";
import { formatBDT, formatDateTime, cn } from "@/lib/utils";
import { StatusPill } from "@/components/account/StatusPill";
import { ReceiptActions } from "@/components/account/ReceiptActions";

export const metadata: Metadata = { title: "Order Details", robots: { index: false, follow: false } };

const STEPS = ["pending", "confirmed", "processing", "shipped", "delivered"];

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return null;

  await connectDB();
  // Scoped by user — customers can only open their own orders.
  const order = await Order.findOne({ _id: id, user: user._id }).lean<IOrder>();
  if (!order) notFound();

  const activeIndex = STEPS.indexOf(order.status);
  const cancelled = ["cancelled", "returned"].includes(order.status);

  return (
    <div>
      <Link href="/account/orders" className="text-[11px] uppercase tracking-[0.16em] text-brown">
        ← All orders
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3 border-b border-line pb-5">
        <div>
          <h2 className="font-serif text-2xl">{order.orderNumber}</h2>
          <p className="mt-1 text-[11.5px] text-muted">Placed {formatDateTime(order.createdAt)}</p>
          <p className="mt-0.5 text-[11.5px] text-muted">Tracking ref: {order.trackingCode}</p>
        </div>
        <div className="text-right">
          <StatusPill status={order.status} />
          <p className="mt-2 text-lg font-medium">{formatBDT(order.total)}</p>
          <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{order.paymentMethod} · {order.paymentStatus}</p>
        </div>
      </div>

      {!cancelled ? (
        <ol className="my-7 flex items-start justify-between gap-1">
          {STEPS.map((step, i) => (
            <li key={step} className="flex flex-1 flex-col items-center text-center">
              <span className="flex w-full items-center">
                <span className={cn("h-px flex-1", i === 0 ? "bg-transparent" : activeIndex >= i ? "bg-brown" : "bg-line")} />
                <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px]",
                  activeIndex >= i ? "border-brown bg-brown text-ivory" : "border-line bg-ivory text-muted")}>{i + 1}</span>
                <span className={cn("h-px flex-1", i === STEPS.length - 1 ? "bg-transparent" : activeIndex > i ? "bg-brown" : "bg-line")} />
              </span>
              <span className={cn("mt-2 text-[10px] uppercase tracking-[0.1em]", activeIndex >= i ? "text-ink" : "text-muted")}>{step}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="my-6 bg-red-50 px-3 py-2 text-[12px] text-red-800">This order is {order.status}.</p>
      )}

      <div className="grid gap-8 md:grid-cols-[1fr_260px]">
        <div>
          <h3 className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em]">Items</h3>
          <ul className="divide-y divide-line border-y border-line">
            {order.items.map((item, index) => (
              <li key={`${item.sku}-${index}`} className="flex gap-3 py-3">
                <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-beige">
                  {item.image ? <Image src={item.image} alt="" fill sizes="64px" className="object-cover" /> : null}
                </div>
                <div className="flex-1">
                  <Link href={`/product/${item.slug}`} className="text-[13px] font-medium hover:text-brown">{item.name}</Link>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {[item.size, item.color].filter(Boolean).join(" · ")} · SKU {item.sku}
                  </p>
                  <p className="mt-1 text-[11.5px] text-muted">Qty {item.quantity} × {formatBDT(item.price)}</p>
                </div>
                <span className="text-[13px]">{formatBDT(item.lineTotal)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-5 space-y-1.5 text-[12.5px]">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatBDT(order.subtotal)}</dd></div>
            {order.discount > 0 ? (
              <div className="flex justify-between text-emerald-700"><dt>Discount ({order.couponCode})</dt><dd>−{formatBDT(order.discount)}</dd></div>
            ) : null}
            <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{order.shippingCharge === 0 ? "Free" : formatBDT(order.shippingCharge)}</dd></div>
            <div className="flex justify-between border-t border-ink/20 pt-2 text-[14px] font-medium"><dt>Total</dt><dd>{formatBDT(order.total)}</dd></div>
          </dl>
        </div>

        <aside className="space-y-5">
          <div>
            <h3 className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em]">Delivery address</h3>
            <p className="text-[12.5px] leading-relaxed text-ink-soft">
              {order.customer.name}<br />{order.customer.phone}<br />
              {order.shippingAddress.address}<br />
              {order.shippingAddress.city}, {order.shippingAddress.district}
              {order.shippingAddress.note ? <><br /><span className="text-muted">Note: {order.shippingAddress.note}</span></> : null}
            </p>
          </div>
          <div>
            <h3 className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em]">Status history</h3>
            <ul className="space-y-2">
              {order.statusHistory.map((event, i) => (
                <li key={i} className="text-[11.5px] text-ink-soft">
                  <span className="capitalize">{event.status}</span>
                  <span className="block text-[10.5px] text-muted">{formatDateTime(event.at)}{event.note ? ` · ${event.note}` : ""}</span>
                </li>
              ))}
            </ul>
          </div>
          {/* Invoice unlocks on delivery; before that the printable receipt is offered. */}
          <div>
            <h3 className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em]">
              {order.status === "delivered" ? "Invoice" : "Receipt"}
            </h3>
            <ReceiptActions
              orderId={String(order._id)}
              orderNumber={order.orderNumber}
              itemCount={order.items.reduce((sum, item) => sum + item.quantity, 0)}
              totalLabel={formatBDT(order.total)}
              invoiceAvailable={order.status === "delivered"}
              orderStatus={order.status}
            />
          </div>

          {order.status === "pending" ? (
            <p className="bg-beige/60 px-3 py-2.5 text-[11.5px] leading-relaxed text-ink-soft">
              Waiting for our team to confirm. You will get a notification here as soon as it is
              processed — no need to call.
            </p>
          ) : null}

          <Link href="/contact" className="block border border-line px-3 py-2 text-center text-[11px] uppercase tracking-[0.14em] hover:border-ink">
            Need help with this order?
          </Link>
        </aside>
      </div>
    </div>
  );
}
