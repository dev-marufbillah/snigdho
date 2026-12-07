import { checkoutSchema } from "@/lib/validations";
import { fail, getClientIp, ok, parseBody, rateLimit, guard } from "@/lib/api";
import { createOrder, OrderError } from "@/services/orders";
import { getCustomerSession } from "@/lib/auth/session";
import { notifyOrderStatus } from "@/services/notifications";
import { emailConfigured, orderConfirmationEmail, sendEmail } from "@/lib/email";
import { formatBDT } from "@/lib/utils";
import { env } from "@/lib/env";

/** POST /api/orders — place an order (guest or signed-in). */
export const POST = guard(async (request: Request) => {
  const limit = rateLimit(`order:${getClientIp(request)}`, 10, 10 * 60 * 1000);
  if (!limit.allowed) return fail("Too many attempts. Please wait a moment and retry.", 429);

  const payload = await parseBody(request, checkoutSchema);
  const session = await getCustomerSession();

  try {
    const order = await createOrder({
      customer: payload.customer,
      shippingAddress: payload.shippingAddress,
      items: payload.items.map((item) => ({
        productId: item.productId,
        size: item.size ?? "",
        color: item.color ?? "",
        quantity: item.quantity,
      })),
      couponCode: payload.couponCode || undefined,
      paymentMethod: payload.paymentMethod ?? "cod",
      paymentRef: payload.paymentRef || undefined,
      userId: session?.sub ?? null,
    });

    // The customer's inbox gets its first entry the moment the order exists.
    await notifyOrderStatus({
      _id: String(order._id),
      user: order.user as unknown as string | null,
      orderNumber: order.orderNumber,
      status: order.status,
    });

    /* Confirmation email. Fire-and-forget: a mail outage must never fail checkout,
     * and the order is already committed by this point. */
    if (emailConfigured() && payload.customer.email) {
      const mail = orderConfirmationEmail({
        orderNumber: order.orderNumber,
        total: formatBDT(order.total),
        href: `${env.appUrl}/account/orders`,
      });
      void sendEmail({ to: payload.customer.email, subject: mail.subject, html: mail.html }).then((result) => {
        if (!result.sent) console.error("[order-email]", result.provider, result.error);
      });
    }

    return ok(
      {
        orderId: String(order._id),
        orderNumber: order.orderNumber,
        trackingCode: order.trackingCode,
        total: order.total,
        status: order.status,
        paymentMethod: order.paymentMethod,
        paymentRef: order.paymentRef ?? "",
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof OrderError) return fail(error.message, error.status);
    console.error("[create-order]", error);
    return fail("We could not place your order. Please try again.", 500);
  }
});
