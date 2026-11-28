import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/connect";
import { Order } from "@/models";
import { formatBDT, formatDate } from "@/lib/utils";
import { EmptyState, ButtonLink } from "@/components/ui";
import { StatusPill } from "@/components/account/StatusPill";
import { ShoppingBag } from "lucide-react";

export const metadata: Metadata = { title: "My Orders", robots: { index: false, follow: false } };

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  await connectDB();
  const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(50).lean();

  return (
    <div>
      <h2 className="mb-5 font-serif text-xl">Order history</h2>
      {orders.length ? (
        <div className="divide-y divide-line border-y border-line">
          {orders.map((order) => (
            <div key={String(order._id)} className="flex flex-wrap items-center justify-between gap-4 py-5">
              <div className="min-w-40">
                <Link href={`/account/orders/${order._id}`} className="text-[13.5px] font-medium hover:text-brown">
                  {order.orderNumber}
                </Link>
                <p className="mt-0.5 text-[11px] text-muted">{formatDate(order.createdAt)}</p>
              </div>
              <p className="text-[12px] text-muted">
                {order.items.reduce((sum, i) => sum + i.quantity, 0)} item(s)
              </p>
              <StatusPill status={order.status} />
              <span className="text-[13px] font-medium">{formatBDT(order.total)}</span>
              <Link
                href={`/account/orders/${order._id}`}
                className="text-[11px] uppercase tracking-[0.14em] text-brown hover:underline"
              >
                Details
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<ShoppingBag size={30} strokeWidth={1} />}
          title="No orders yet"
          description="When you place an order it will appear here with live tracking."
          action={<ButtonLink href="/shop" size="sm">Browse the collection</ButtonLink>}
        />
      )}
    </div>
  );
}
