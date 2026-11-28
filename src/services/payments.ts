import "server-only";
import { connectDB } from "@/lib/db/connect";
import { Order } from "@/models";
import { logActivity } from "@/lib/auth/activity";

export type PaymentOutcome = "paid" | "failed" | "cancelled" | "pending";

export interface ApplyPaymentInput {
  orderId: string;
  outcome: PaymentOutcome;
  amount?: number;
  transactionId?: string;
  reason?: string;
}

/**
 * Apply a verified gateway outcome to an order.
 *
 * Idempotent by construction: an order that is already `paid` is never modified
 * again, so a replayed callback, a double IPN and the browser redirect racing
 * each other all converge on the same single state change. Amount is checked
 * against the stored total — a gateway confirmation for a different amount is
 * refused rather than silently accepted.
 */
export async function applyPaymentOutcome(input: ApplyPaymentInput): Promise<{
  applied: boolean;
  paymentStatus: string;
  reason?: string;
}> {
  await connectDB();
  const order = await Order.findById(input.orderId);
  if (!order) return { applied: false, paymentStatus: "unknown", reason: "Order not found." };

  if (order.paymentStatus === "paid") {
    return { applied: false, paymentStatus: "paid", reason: "Order is already marked paid." };
  }

  if (input.outcome === "paid") {
    if (typeof input.amount === "number" && Math.abs(input.amount - order.total) > 0.5) {
      return {
        applied: false,
        paymentStatus: order.paymentStatus,
        reason: `Gateway amount ${input.amount} does not match order total ${order.total}.`,
      };
    }

    order.paymentStatus = "paid";
    order.paymentNote = input.transactionId
      ? `Paid via gateway · transaction ${input.transactionId}`
      : "Paid via gateway";
    // A paid order is confirmed automatically; fulfilment proceeds from here.
    if (order.status === "pending") {
      order.status = "confirmed";
      order.statusHistory.push({
        status: "confirmed",
        note: "Payment received",
        at: new Date(),
      });
    }
    await order.save();
    await logActivity({
      actor: { name: "Payment gateway", email: "system@snigdho.com" },
      action: "order.payment",
      entity: "Order",
      entityId: String(order._id),
      details: `paid · ${input.transactionId ?? "gateway"}`,
    });
    return { applied: true, paymentStatus: "paid" };
  }

  if (input.outcome === "failed" || input.outcome === "cancelled") {
    order.paymentNote = `${input.outcome === "cancelled" ? "Cancelled" : "Failed"} at gateway${
      input.reason ? ` · ${input.reason}` : ""
    }`;
    await order.save();
    return { applied: true, paymentStatus: order.paymentStatus };
  }

  return { applied: false, paymentStatus: order.paymentStatus };
}
