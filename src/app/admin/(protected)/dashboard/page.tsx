import Link from "next/link";
import type { Metadata } from "next";
import {
  AlertTriangle, ArrowUpRight, Boxes, CheckCircle2, Clock, MessageSquare, Package, ShoppingCart, TrendingUp, Users, XCircle,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { getDashboardStats } from "@/services/orders";
import { getCurrentAdmin } from "@/lib/auth/session";
import { AdminPageHeader, Panel, StatCard } from "@/components/admin/ui";
import { RevenueChart, BestSellersChart } from "@/components/admin/DashboardCharts";
import { StatusPill } from "@/components/account/StatusPill";
import { formatBDT, formatDate, formatNumber, truncate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard" };

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  await requireAdmin("dashboard:view");
  const admin = await getCurrentAdmin();
  const { denied } = await searchParams;
  const stats = await getDashboardStats();

  return (
    <div>
      <AdminPageHeader
        title={`Welcome back, ${admin?.name.split(" ")[0] ?? "Admin"}`}
        description="Live figures straight from your database — revenue, orders, stock and customers."
        action={
          <Link
            href="/admin/products/new"
            className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brown-dark"
          >
            <Package size={13} /> Add product
          </Link>
        }
      />

      {denied ? (
        <p className="mb-5 border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
          Your role does not have access to that section.
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total revenue"
          value={formatBDT(stats.revenue)}
          hint="Excludes cancelled & returned"
          icon={<TrendingUp size={15} />}
        />
        <StatCard label="Total orders" value={formatNumber(stats.totalOrders)} hint="All time" icon={<ShoppingCart size={15} />} />
        <StatCard label="Pending" value={formatNumber(stats.pending)} hint="Awaiting confirmation" tone="warning" icon={<Clock size={15} />} />
        <StatCard label="Processing" value={formatNumber(stats.processing)} hint="Confirmed + shipped" icon={<Boxes size={15} />} />
        <StatCard label="Delivered" value={formatNumber(stats.completed)} hint="Completed orders" tone="success" icon={<CheckCircle2 size={15} />} />
        <StatCard label="Cancelled / Returned" value={formatNumber(stats.cancelled)} tone="danger" icon={<XCircle size={15} />} />
        <StatCard label="Products" value={formatNumber(stats.totalProducts)} hint={`${stats.activeProducts} published`} icon={<Package size={15} />} />
        <StatCard label="Customers" value={formatNumber(stats.totalCustomers)} hint="Unique buyers" icon={<Users size={15} />} />
        <StatCard
          label="New messages"
          value={formatNumber(stats.newMessages)}
          hint={stats.newMessages > 0 ? "From the contact form — reply in Messages" : "Contact form inbox is clear"}
          tone={stats.newMessages > 0 ? "warning" : undefined}
          icon={<MessageSquare size={15} />}
        />
      </div>

      {stats.lowStock > 0 ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="flex items-center gap-2 text-[12.5px] text-amber-900">
            <AlertTriangle size={14} />
            {stats.lowStock} product{stats.lowStock === 1 ? " is" : "s are"} at or below the low-stock threshold.
          </p>
          <Link
            href="/admin/products?stock=low"
            className="flex items-center gap-1 text-[11px] uppercase tracking-[0.12em] text-amber-900 underline"
          >
            Review stock <ArrowUpRight size={12} />
          </Link>
        </div>
      ) : null}

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Revenue — last 30 days" description="Sum of non-cancelled orders per day">
          <RevenueChart data={stats.series} />
        </Panel>
        <Panel title="Best-selling products" description="Ranked by units sold">
          {stats.bestSellers.length ? (
            <BestSellersChart
              data={stats.bestSellers.map((p) => ({ name: truncate(p.name, 18), soldCount: p.soldCount }))}
            />
          ) : (
            <p className="py-12 text-center text-[12px] text-muted">No sales recorded yet.</p>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel
          title="Recent orders"
          actions={
            <Link href="/admin/orders" className="text-[10.5px] uppercase tracking-[0.12em] text-brown hover:underline">
              View all
            </Link>
          }
          padded={false}
        >
          {stats.recentOrders.length ? (
            <ul className="divide-y divide-line/70">
              {stats.recentOrders.map((order) => (
                <li key={String(order._id)}>
                  <Link
                    href={`/admin/orders/${order._id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[#faf8f4]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium">{order.orderNumber}</p>
                      <p className="truncate text-[11px] text-muted">
                        {order.customer.name} · {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <StatusPill status={order.status} />
                      <span className="text-[12px] font-medium">{formatBDT(order.total)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-12 text-center text-[12px] text-muted">No orders yet.</p>
          )}
        </Panel>

        <Panel
          title="Recent customers"
          actions={
            <Link href="/admin/customers" className="text-[10.5px] uppercase tracking-[0.12em] text-brown hover:underline">
              View all
            </Link>
          }
          padded={false}
        >
          {stats.recentCustomers.length ? (
            <ul className="divide-y divide-line/70">
              {stats.recentCustomers.map((customer) => (
                <li key={String(customer._id)} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-beige text-[10px] font-medium text-ink-soft">
                      {customer.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px]">{customer.name}</p>
                      <p className="truncate text-[11px] text-muted">{customer.email}</p>
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted">{formatDate(customer.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-12 text-center text-[12px] text-muted">No customers yet.</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
