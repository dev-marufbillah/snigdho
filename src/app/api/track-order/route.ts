import { trackOrderSchema } from "@/lib/validations";
import { fail, getClientIp, ok, parseBody, rateLimit, guard } from "@/lib/api";
import { getOrderByNumber } from "@/services/orders";

/** POST /api/track-order — public tracking, requires order number + phone. */
export const POST = guard(async (request: Request) => {
  const limit = rateLimit(`track:${getClientIp(request)}`, 20, 10 * 60 * 1000);
  if (!limit.allowed) return fail("Too many lookups. Please try again shortly.", 429);

  const payload = await parseBody(request, trackOrderSchema);
  const order = await getOrderByNumber(payload.orderNumber);

  // Require the phone number to match so orders can't be enumerated.
  const normalise = (value: string) => value.replace(/\D/g, "").slice(-10);
  if (!order || normalise(order.customer.phone) !== normalise(payload.phone)) {
    return fail("No order found with those details.", 404);
  }

  return ok({
    orderNumber: order.orderNumber,
    status: order.status,
    statusHistory: order.statusHistory,
    trackingCode: order.trackingCode,
    courier: order.courier?.name
      ? {
          name: order.courier.name,
          trackingCode: order.courier.trackingCode ?? "",
          trackingUrl: order.courier.trackingUrl ?? "",
        }
      : null,
    total: order.total,
    createdAt: order.createdAt,
    items: order.items.map((i) => ({ name: i.name, quantity: i.quantity, size: i.size, color: i.color })),
    shippingAddress: order.shippingAddress,
    estimatedDelivery: "Inside Dhaka 1–2 days · Outside Dhaka 3–5 days",
  });
});
