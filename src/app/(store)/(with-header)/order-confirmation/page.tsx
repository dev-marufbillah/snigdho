import type { Metadata } from "next";
import Link from "next/link";
import { Check, Package, Phone, Truck } from "lucide-react";
import { getOrderByNumber } from "@/services/orders";
import { getCachedSiteSettings } from "@/services/settings";
import { PaymentInstructions } from "@/components/checkout/PaymentInstructions";
import { formatBDT, formatDate } from "@/lib/utils";
import { ButtonLink } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Confirmed",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ order?: string }>;

export default async function OrderConfirmationPage({ searchParams }: { searchParams: SearchParams }) {
  const { order: orderNumber } = await searchParams;
  const order = orderNumber ? await getOrderByNumber(orderNumber) : null;
  /* Manual-payment numbers are admin-editable; only the method the shopper picked is shown. */
  const site = await getCachedSiteSettings();

  return (
    <div className="container-x pb-24 pt-32">
      <div className="mx-auto max-w-2xl text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
          <Check size={28} className="text-emerald-700" strokeWidth={1.6} />
        </span>
        <p className="eyebrow mt-6 text-brown">Thank you</p>
        <h1 className="mt-2 font-serif text-[clamp(1.9rem,4.5vw,3rem)]">
          {order ? "Your order is confirmed" : "Order received"}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {order
            ? "Our team will call you shortly to confirm your delivery details."
            : "If you completed checkout, we have received your order and will confirm it shortly."}
        </p>

        {order ? (
          <div className="mt-8 border border-line bg-white/60 p-6 text-left">
            {/* Stacks on mobile: the order number is longer than the space a
                side-by-side date label leaves at 360-390 px, so they used to overlap. */}
            <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="min-w-0">
                <p className="text-[10.5px] uppercase tracking-[0.18em] text-muted">Order number</p>
                <p className="mt-1 break-words font-serif text-xl leading-tight">{order.orderNumber}</p>
              </div>
              <div className="sm:text-right">
                <p className="text-[10.5px] uppercase tracking-[0.18em] text-muted">Placed</p>
                <p className="mt-1 text-[13px]">{formatDate(order.createdAt)}</p>
              </div>
            </div>

            <ul className="divide-y divide-line/70 py-2">
              {order.items.map((item, index) => (
                <li key={`${item.sku}-${index}`} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                  <span>
                    {item.name}
                    <span className="ml-2 text-[11px] text-muted">
                      {[item.size, item.color].filter(Boolean).join(" · ")} × {item.quantity}
                    </span>
                  </span>
                  <span>{formatBDT(item.lineTotal)}</span>
                </li>
              ))}
            </ul>

            <dl className="space-y-1.5 border-t border-line pt-4 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>{formatBDT(order.subtotal)}</dd>
              </div>
              {order.discount > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount ({order.couponCode})</dt>
                  <dd>−{formatBDT(order.discount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd>{order.shippingCharge === 0 ? "Free" : formatBDT(order.shippingCharge)}</dd>
              </div>
              <div className="flex justify-between border-t border-ink/20 pt-2 text-[15px] font-medium">
                <dt>Total</dt>
                <dd>{formatBDT(order.total)}</dd>
              </div>
            </dl>

            <div className="mt-5 grid gap-3 border-t border-line pt-4 text-[12px] text-ink-soft sm:grid-cols-2">
              <p className="flex items-start gap-2">
                <Truck size={14} className="mt-0.5 text-brown" />
                Delivering to {order.shippingAddress.city}, {order.shippingAddress.district}
              </p>
              <p className="flex items-start gap-2">
                <Phone size={14} className="mt-0.5 text-brown" />
                {order.customer.phone}
              </p>
              <p className="flex items-start gap-2 sm:col-span-2">
                <Package size={14} className="mt-0.5 text-brown" />
                Tracking reference: <strong className="font-medium">{order.trackingCode}</strong>
              </p>
            </div>
          </div>
        ) : null}

        {order && order.paymentStatus !== "paid" ? (
          <PaymentInstructions
            info={{
              method: order.paymentMethod,
              amount: order.total,
              orderNumber: order.orderNumber,
              bkash: site.payments?.bkash,
              nagad: site.payments?.nagad,
              bank: site.payments?.bank,
            }}
          />
        ) : null}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <ButtonLink href="/shop">Continue Shopping</ButtonLink>
          <ButtonLink href="/track-order" variant="outline">
            Track Order
          </ButtonLink>
        </div>
        <p className="mt-6 text-[11.5px] text-muted">
          Need help? <Link href="/contact" className="underline hover:text-ink">Contact our team</Link> — Saturday to Thursday, 10:00–19:00.
        </p>
      </div>
    </div>
  );
}
