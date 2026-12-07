import { connectDB } from "@/lib/db/connect";
import { Courier, Order, type IOrder } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { orderCourierSchema } from "@/lib/validations";
import { fail, ok, parseBody, guard } from "@/lib/api";
import { logActivity } from "@/lib/auth/activity";
import { notifyOrderStatus } from "@/services/notifications";
import { revalidatePath } from "next/cache";

type Params = { params: Promise<{ id: string }> };

/**
 * POST /api/admin/orders/[id]/courier — hand a parcel to a courier in one click.
 *
 * The admin picks a saved partner and types (or leaves blank, so we generate one) a tracking code.
 * The order moves to `shipped`, the shopper gets the usual status notification, and the tracking
 * link is built from the partner's `trackingUrlPattern` so nobody has to paste URLs by hand.
 */
export const POST = guard(async (request: Request, context: Params) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "orders:write")) return fail("You do not have permission.", 403);

  const { id } = await context.params;
  await connectDB();

  const payload = await parseBody(request, orderCourierSchema);
  const order = await Order.findById(id);
  if (!order) return fail("Order not found.", 404);

  const partner = payload.partner ? await Courier.findById(payload.partner).lean<{
    _id: string;
    name: string;
    trackingUrlPattern?: string;
  }>() : null;

  const name = partner?.name || payload.name?.trim() || "";
  if (!name) return fail("Choose a courier (or type its name) before handing the parcel over.", 422);

  /*
   * A courier without a printed label still needs a reference we can quote on the phone, so when no
   * code is typed we generate a short one from the order number — deterministic and easy to read out.
   */
  const trackingCode =
    payload.trackingCode?.trim() ||
    `${order.orderNumber.replace(/[^0-9]/g, "").slice(-8)}`;

  const trackingUrl = partner?.trackingUrlPattern
    ? partner.trackingUrlPattern.replace("{code}", encodeURIComponent(trackingCode))
    : "";

  order.courier = {
    /* `null` clears the reference when the courier was typed ad hoc rather than picked. */
    partner: (partner ? partner._id : null) as unknown as string,
    name,
    trackingCode,
    trackingUrl: trackingUrl || undefined,
    handedAt: new Date(),
  } as IOrder["courier"];

  /* Handing over means it is on its way — only advance, never move a delivered order backwards. */
  if (order.status !== "delivered" && order.status !== "returned") {
    order.status = "shipped";
    order.statusHistory.push({
      status: "shipped",
      note: `Handed to ${name}${trackingCode ? ` · ${trackingCode}` : ""}`,
      at: new Date(),
    });
  }
  await order.save();

  await logActivity({
    actor: admin,
    action: "order.courier",
    entity: "Order",
    entityId: id,
    details: `${name} · ${trackingCode}`,
  });

  await notifyOrderStatus({
    _id: String(order._id),
    user: order.user as unknown as string | null,
    orderNumber: order.orderNumber,
    status: "shipped",
    note: trackingCode ? `With ${name} · tracking ${trackingCode}` : `With ${name}`,
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/account/orders");
  revalidatePath("/account/notifications");

  return ok({ name, trackingCode, trackingUrl, status: order.status });
});
