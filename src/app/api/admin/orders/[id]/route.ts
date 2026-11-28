import { connectDB } from "@/lib/db/connect";
import { Order, type IOrder } from "@/models";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { orderStatusSchema, orderNotesSchema } from "@/lib/validations";
import { fail, ok, parseBody, guard } from "@/lib/api";
import { logActivity } from "@/lib/auth/activity";
import { restoreOrderStock } from "@/services/orders";
import { notifyOrderStatus } from "@/services/notifications";
import { revalidatePath } from "next/cache";

type Params = { params: Promise<{ id: string }> };

export const GET = guard(async (_request: Request, context: Params) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "orders:read")) return fail("You do not have permission.", 403);

  await connectDB();
  const { id } = await context.params;
  const order = await Order.findById(id).lean<IOrder>();
  if (!order) return fail("Order not found.", 404);
  return ok(order);
});

/** PATCH /api/admin/orders/[id] — update status and/or payment status. */
export const PATCH = guard(async (request: Request, context: Params) => {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("You need to sign in.", 401);
  if (!hasPermission(admin.role, "orders:write")) return fail("You do not have permission.", 403);

  const { id } = await context.params;
  const url = new URL(request.url);
  const mode = url.searchParams.get("mode");

  await connectDB();
  const order = await Order.findById(id);
  if (!order) return fail("Order not found.", 404);

  if (mode === "notes") {
    const payload = await parseBody(request, orderNotesSchema);
    order.adminNotes = payload.adminNotes || undefined;
    await order.save();
    await logActivity({ actor: admin, action: "order.notes", entity: "Order", entityId: id });
    return ok({ updated: true });
  }

  const payload = await parseBody(request, orderStatusSchema);
  const previous = order.status;

  if (previous !== payload.status) {
    order.status = payload.status;
    order.statusHistory.push({
      status: payload.status,
      note: payload.note || undefined,
      at: new Date(),
    });
    // Cancelling or returning an order puts the stock back once.
    if ((payload.status === "cancelled" || payload.status === "returned") && !order.stockRestored) {
      await restoreOrderStock(id);
    }
  }
  if (payload.paymentStatus) order.paymentStatus = payload.paymentStatus;
  await order.save();

  await logActivity({
    actor: admin, action: "order.status", entity: "Order", entityId: id,
    details: `${previous} → ${payload.status}`,
  });
  // Tell the customer their order moved, unless it is still pending.
  if (order.status !== "pending") {
    await notifyOrderStatus({
      _id: String(order._id),
      user: order.user as unknown as string | null,
      orderNumber: order.orderNumber,
      status: order.status,
      note: payload.note || undefined,
    });
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/account/orders");
  revalidatePath("/account/notifications");
  return ok({ status: order.status, paymentStatus: order.paymentStatus });
});
