import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminPageHeader } from "@/components/admin/ui";
import {
  CourierManager,
  type CourierRow,
  type CourierShipment,
  type PendingParcel,
} from "@/components/admin/CourierManager";
import { connectDB } from "@/lib/db/connect";
import { Courier, Order, type ICourier } from "@/models";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Couriers" };

/**
 * Admin → Couriers.
 *
 * `sentCount` / `totalSpend` per partner and the ledger below come straight from the orders
 * collection (`courier.name` + `courier.handedAt`), so nothing is double-booked: an order is one
 * parcel, and the courier cost is the partner's configured delivery charge at hand-over time.
 */
export default async function AdminCouriersPage() {
  await requireAdmin("couriers:write");
  await connectDB();

  const [couriers, shipped, waiting] = await Promise.all([
    Courier.find({}).sort({ order: 1, name: 1 }).lean<ICourier[]>(),
    Order.find({ "courier.handedAt": { $ne: null } })
      .sort({ "courier.handedAt": -1 })
      .limit(200)
      .lean(),
    Order.find({
      status: { $in: ["pending", "confirmed", "processing"] },
      $or: [{ "courier.name": { $in: ["", null] } }, { "courier.name": { $exists: false } }],
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
  ]);

  const byName = new Map(couriers.map((courier) => [courier.name.toLowerCase(), courier]));

  const sent = new Map<string, { count: number; spend: number }>();
  for (const order of shipped) {
    const key = (order.courier?.name ?? "").toLowerCase();
    if (!key) continue;
    const partner = byName.get(key);
    const charge = partner?.deliveryCharge ?? 0;
    const current = sent.get(key) ?? { count: 0, spend: 0 };
    sent.set(key, { count: current.count + 1, spend: current.spend + charge });
  }

  const rows: CourierRow[] = couriers.map((courier) => {
    const stats = sent.get(courier.name.toLowerCase()) ?? { count: 0, spend: 0 };
    return {
      _id: String(courier._id),
      name: courier.name,
      logo: courier.logo ?? "",
      phone: courier.phone ?? "",
      website: courier.website ?? "",
      trackingUrlPattern: courier.trackingUrlPattern ?? "",
      deliveryCharge: courier.deliveryCharge ?? 0,
      codCharge: courier.codCharge ?? 0,
      coverage: courier.coverage ?? "",
      notes: courier.notes ?? "",
      isActive: courier.isActive,
      order: courier.order ?? 0,
      sentCount: stats.count,
      totalSpend: stats.spend,
    };
  });

  const shipments: CourierShipment[] = shipped.map((order) => {
    const partner = byName.get((order.courier?.name ?? "").toLowerCase());
    return {
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      customer: order.customer?.name ?? "—",
      courier: order.courier?.name ?? "—",
      trackingCode: order.courier?.trackingCode ?? "",
      trackingUrl: order.courier?.trackingUrl ?? "",
      total: order.total ?? 0,
      deliveryCharge: partner?.deliveryCharge ?? 0,
      handedAt:
        (order.courier?.handedAt ? new Date(order.courier.handedAt).toISOString() : new Date().toISOString()),
      status: order.status,
    };
  });

  const totals = shipments.reduce(
    (sum, shipment) => ({ parcels: sum.parcels + 1, spend: sum.spend + shipment.deliveryCharge }),
    { parcels: 0, spend: 0 },
  );

  const pending: PendingParcel[] = waiting.map((order) => ({
    orderId: String(order._id),
    orderNumber: order.orderNumber,
    customer: order.customer?.name ?? "—",
    city: order.shippingAddress?.city ?? "—",
    total: order.total ?? 0,
  }));

  return (
    <div>
      <AdminPageHeader
        title="Couriers"
        description="Every delivery partner in one place — add them once, hand any order over in one click, and keep the courier bill straight."
      />
      <CourierManager couriers={rows} shipments={shipments} totals={totals} pending={pending} />
    </div>
  );
}
