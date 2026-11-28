import type { Metadata } from "next";
import Link from "next/link";
import { Package, Heart, MapPin, ShoppingBag } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { connectDB } from "@/lib/db/connect";
import { Address, Order } from "@/models";
import { formatBDT, formatDate } from "@/lib/utils";
import { Badge, ButtonLink, EmptyState } from "@/components/ui";
import { StatusPill } from "@/components/account/StatusPill";

export const metadata: Metadata = { title: "My Account", robots: { index: false, follow: false } };

export default async function AccountOverviewPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  await connectDB();
  const [orders, addressCount, wishlistCount] = await Promise.all([
    Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(3).lean(),
    Address.countDocuments({ user: user._id }),
    Promise.resolve((user.wishlist ?? []).length),
  ]);
  const totalOrders = await Order.countDocuments({ user: user._id });

  const stats = [
    { label: "Orders placed", value: totalOrders, icon: Package, href: "/account/orders" },
    { label: "Saved items", value: wishlistCount, icon: Heart, href: "/wishlist" },
    { label: "Saved addresses", value: addressCount, icon: MapPin, href: "/account/addresses" },
  ];

  return (
    <div className="space-y-10">
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="group border border-line bg-white/50 p-5 transition-colors hover:border-ink/30"
          >
            <stat.icon size={17} strokeWidth={1.4} className="text-brown" />
            <p className="mt-3 font-serif text-2xl">{stat.value}</p>
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted">{stat.label}</p>
          </Link>
        ))}
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-xl">Recent orders</h2>
          <Link href="/account/orders" className="text-[11px] uppercase tracking-[0.16em] text-brown">
            View all
          </Link>
        </div>
        {orders.length ? (
          <div className="divide-y divide-line border-y border-line">
            {orders.map((order) => (
              <Link
                key={String(order._id)}
                href={`/account/orders/${order._id}`}
                className="flex flex-wrap items-center justify-between gap-3 py-4 transition-colors hover:bg-white/40"
              >
                <div>
                  <p className="text-[13px] font-medium">{order.orderNumber}</p>
                  <p className="text-[11px] text-muted">
                    {formatDate(order.createdAt)} · {order.items.length} item{order.items.length === 1 ? "" : "s"}
                  </p>
                </div>
                <StatusPill status={order.status} />
                <span className="text-[13px] font-medium">{formatBDT(order.total)}</span>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<ShoppingBag size={30} strokeWidth={1} />}
            title="No orders yet"
            description="Your first order will show up here."
            action={<ButtonLink href="/shop" size="sm">Start shopping</ButtonLink>}
          />
        )}
      </section>

      {user.wishlist?.length ? (
        <section>
          <h2 className="mb-4 font-serif text-xl">Wishlist</h2>
          <div className="flex items-center justify-between border border-line bg-white/50 p-4">
            <p className="text-[13px] text-ink-soft">
              You have {user.wishlist.length} saved item{user.wishlist.length === 1 ? "" : "s"}.
            </p>
            <ButtonLink href="/wishlist" size="sm" variant="outline">View wishlist</ButtonLink>
          </div>
        </section>
      ) : null}

      <section className="border border-line bg-white/40 p-5">
        <Badge tone="dark">Tip</Badge>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
          Keep your phone number up to date so our delivery team can reach you. Update it in{" "}
          <Link href="/account/profile" className="text-brown underline">your profile</Link>.
        </p>
      </section>
    </div>
  );
}
