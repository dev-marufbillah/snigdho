import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Printer } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { Courier, Order, type ICourier, type IOrder } from "@/models";
import { AdminPageHeader, Panel } from "@/components/admin/ui";
import { OrderStatusPanel } from "@/components/admin/OrderStatusPanel";
import { HandToCourier } from "@/components/admin/HandToCourier";
import { StatusPill } from "@/components/account/StatusPill";
import { formatBDT, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Order Details" };

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("orders:read");
  const { id } = await params;
  await connectDB();
  const order = await Order.findById(id).lean<IOrder>();
  if (!order) notFound();

  const partners = await Courier.find({ isActive: true }).sort({ order: 1, name: 1 }).lean<ICourier[]>();
  const currentCourier = order.courier?.name
    ? {
        name: order.courier.name,
        trackingCode: order.courier.trackingCode ?? "",
        trackingUrl: order.courier.trackingUrl ?? "",
        handedAt: order.courier.handedAt ? formatDateTime(order.courier.handedAt) : "—",
      }
    : null;

  return (
    <div>
      <AdminPageHeader
        title={order.orderNumber}
        description={`Placed ${formatDateTime(order.createdAt)} · ${order.items.length} line item(s)`}
        action={
          <div className="flex items-center gap-2">
            <a
              href={`/api/admin/orders/${order._id}/invoice`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 border border-line bg-white px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] text-ink-soft hover:border-ink"
            >
              <Printer size={13} /> Print invoice
            </a>
          </div>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Panel
            title="Items"
            actions={<StatusPill status={order.status} />}
            padded={false}
          >
            <ul className="divide-y divide-line/70">
              {order.items.map((item, index) => (
                <li key={`${item.sku}-${index}`} className="flex gap-3 px-4 py-3">
                  <div className="relative h-16 w-14 shrink-0 overflow-hidden bg-beige">
                    {item.image ? <Image src={item.image} alt="" fill sizes="56px" className="object-cover" /> : null}
                  </div>
                  <div className="flex-1">
                    <Link href={`/product/${item.slug}`} target="_blank" className="text-[12.5px] font-medium hover:text-brown">
                      {item.name}
                    </Link>
                    <p className="text-[11px] text-muted">
                      {[item.size, item.color].filter(Boolean).join(" · ")} · SKU {item.sku}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {item.quantity} × {formatBDT(item.price)}
                    </p>
                  </div>
                  <span className="text-[12.5px] font-medium">{formatBDT(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-line px-4 py-3 text-[12.5px]">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatBDT(order.subtotal)}</dd></div>
              {order.discount > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount {order.couponCode ? `(${order.couponCode})` : ""}</dt>
                  <dd>−{formatBDT(order.discount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{formatBDT(order.shippingCharge)}</dd></div>
              <div className="flex justify-between border-t border-ink/20 pt-2 text-[14px] font-medium"><dt>Total</dt><dd>{formatBDT(order.total)}</dd></div>
            </dl>
          </Panel>

          <div className="grid gap-4 sm:grid-cols-2">
            <Panel title="Customer">
              <dl className="space-y-1.5 text-[12.5px]">
                <div><dt className="text-[10px] uppercase tracking-[0.14em] text-muted">Name</dt><dd>{order.customer.name}</dd></div>
                <div><dt className="text-[10px] uppercase tracking-[0.14em] text-muted">Phone</dt><dd>{order.customer.phone}</dd></div>
                {order.customer.email ? (
                  <div><dt className="text-[10px] uppercase tracking-[0.14em] text-muted">Email</dt><dd className="break-all">{order.customer.email}</dd></div>
                ) : null}
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">Payment</dt>
                  <dd className="capitalize">
                    {order.paymentMethod === "cod"
                      ? "cash on delivery"
                      : order.paymentMethod === "bkash"
                        ? "bKash"
                        : order.paymentMethod === "nagad"
                          ? "Nagad"
                          : order.paymentMethod === "bank"
                            ? "bank transfer"
                            : "card / online"}{" "}
                    ·{" "}
                    <span
                      className={
                        order.paymentStatus === "paid"
                          ? "text-emerald-700"
                          : order.paymentStatus === "refunded"
                            ? "text-amber-700"
                            : "text-ink-soft"
                      }
                    >
                      {order.paymentStatus}
                    </span>
                  </dd>
                  {order.paymentRef ? (
                    <dd className="mt-1 text-[11.5px]">
                      <span className="text-muted">Transaction ID: </span>
                      <span className="font-medium tracking-wide text-ink">{order.paymentRef}</span>
                      <span className="ml-1 text-[10.5px] text-muted">
                        — check this against the {order.paymentMethod === "bank" ? "bank statement" : "wallet SMS"}, then mark the order paid.
                      </span>
                    </dd>
                  ) : null}
                  {order.paymentNote ? (
                    <dd className="mt-0.5 text-[11px] leading-relaxed text-muted">{order.paymentNote}</dd>
                  ) : null}
                </div>
              </dl>
            </Panel>
            <Panel title="Shipping address">
              <p className="text-[12.5px] leading-relaxed text-ink-soft">
                {order.shippingAddress.address}<br />
                {order.shippingAddress.area ? <>{order.shippingAddress.area}<br /></> : null}
                {order.shippingAddress.city}, {order.shippingAddress.district}
                {order.shippingAddress.note ? (
                  <><br /><span className="text-muted">Note: {order.shippingAddress.note}</span></>
                ) : null}
              </p>
              <p className="mt-3 border-t border-line pt-2 text-[11px] text-muted">
                Tracking ref: <strong>{order.trackingCode}</strong>
              </p>
            </Panel>
          </div>

          <Panel title="Timeline">
            <ol className="space-y-2.5">
              {order.statusHistory.map((event, index) => (
                <li key={index} className="flex gap-3 text-[12px]">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brown" />
                  <div>
                    <p className="capitalize">{event.status}</p>
                    <p className="text-[10.5px] text-muted">
                      {formatDateTime(event.at)}
                      {event.note ? ` · ${event.note}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-4">
          <HandToCourier
            orderId={String(order._id)}
            current={currentCourier}
            couriers={partners.map((partner) => ({
              _id: String(partner._id),
              name: partner.name,
              deliveryCharge: partner.deliveryCharge ?? 0,
              logo: partner.logo ?? "",
            }))}
          />
          <OrderStatusPanel
            orderId={String(order._id)}
            currentStatus={order.status}
            currentPayment={order.paymentStatus}
            adminNotes={order.adminNotes ?? ""}
          />
        </div>
      </div>
    </div>
  );
}
