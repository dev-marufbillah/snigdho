import { z } from "zod";
import { connectDB } from "@/lib/db/connect";
import { Order } from "@/models";
import { fail, getClientIp, guard, ok, parseBody, rateLimit } from "@/lib/api";
import { initiatePayment, isPaymentConfigured } from "@/lib/payments/sslcommerz";

const schema = z.object({ orderId: z.string().min(6) });

/**
 * POST /api/payments/sslcommerz/initiate
 * Creates a hosted checkout session for an existing unpaid order and returns the
 * gateway URL. The amount always comes from the order in the database — never
 * from the request body.
 */
export const POST = guard(async (request: Request) => {
  const limit = rateLimit(`pay:${getClientIp(request)}`, 15, 10 * 60 * 1000);
  if (!limit.allowed) return fail("Too many payment attempts. Please wait a moment.", 429);

  if (!isPaymentConfigured()) {
    return fail("Online payment is not configured yet. Please choose cash on delivery.", 503);
  }

  const { orderId } = await parseBody(request, schema);
  await connectDB();
  const order = await Order.findById(orderId);
  if (!order) return fail("Order not found.", 404);
  if (order.paymentMethod === "cod") return fail("This order is set to cash on delivery.", 400);
  if (order.paymentStatus === "paid") return fail("This order has already been paid.", 409);
  if (order.status === "cancelled" || order.status === "returned") {
    return fail("This order can no longer be paid.", 400);
  }

  try {
    const { gatewayUrl } = await initiatePayment({
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      amount: order.total,
      customer: {
        name: order.customer.name,
        email: order.customer.email,
        phone: order.customer.phone,
      },
      shippingAddress: {
        city: order.shippingAddress.city,
        area: order.shippingAddress.area,
        address: order.shippingAddress.address,
        district: order.shippingAddress.district,
      },
      items: order.items.map((item) => ({ name: item.name, quantity: item.quantity, price: item.price })),
    });
    return ok({ gatewayUrl });
  } catch (error) {
    console.error("[payment-initiate]", error);
    return fail("Could not start the payment. Please try cash on delivery or retry.", 502);
  }
});
