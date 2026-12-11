import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import { Order } from "@/models";
import { paymentCredentials, verifyPayment } from "@/lib/payments/sslcommerz";
import { applyPaymentOutcome } from "@/services/payments";

function appUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function toRecord(form: FormData): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === "string") result[key] = value;
  }
  return result;
}

/**
 * Payment callback — the gateway POSTs the shopper back here after checkout.
 *
 * The outcome is never taken from the callback body alone: `verifyPayment` checks
 * the callback signature and then asks the gateway to confirm the transaction,
 * and the amount must equal the stored order total. Failure modes redirect the
 * shopper back to the order page with a message.
 */
export async function POST(request: Request) {
  let payload: Record<string, string>;
  try {
    payload = toRecord(await request.formData());
  } catch {
    /* A malformed callback must go back to the shop, never surface a 500. */
    return NextResponse.redirect(`${appUrl()}/account/orders?payment=invalid`, { status: 303 });
  }

  const orderId = payload.tran_id;
  if (!orderId) return NextResponse.redirect(`${appUrl()}/checkout?payment=invalid`, 303);

  await connectDB();
  const order = await Order.findById(orderId);
  if (!order) return NextResponse.redirect(`${appUrl()}/checkout?payment=invalid`, 303);

  const failed = payload.status === "FAILED" || payload.status === "CANCELLED";
  const orderPath = `/order-confirmation?order=${encodeURIComponent(order.orderNumber)}`;

  if (failed) {
    await applyPaymentOutcome({
      orderId,
      outcome: payload.status === "CANCELLED" ? "cancelled" : "failed",
      reason: payload.error ?? payload.status,
    });
    return NextResponse.redirect(`${appUrl()}${orderPath}&payment=${payload.status.toLowerCase()}`, 303);
  }

  try {
    const verification = await verifyPayment(payload, paymentCredentials());
    if (!verification.verified) {
      console.error("[payment-callback] verification failed:", verification.reason);
      await applyPaymentOutcome({ orderId, outcome: "failed", reason: verification.reason });
      return NextResponse.redirect(`${appUrl()}${orderPath}&payment=failed`, 303);
    }

    const result = await applyPaymentOutcome({
      orderId,
      outcome: "paid",
      amount: verification.amount,
      transactionId: verification.transactionId,
    });

    // The order may refuse the payment (e.g. the confirmed amount does not match
    // the stored total, or the order is already paid). Never tell the shopper
    // "paid" unless the order actually recorded it.
    const alreadyPaid = result.paymentStatus === "paid";
    if (!result.applied && !alreadyPaid) {
      console.error("[payment-callback] not applied:", result.reason);
      return NextResponse.redirect(`${appUrl()}${orderPath}&payment=failed`, 303);
    }
    return NextResponse.redirect(`${appUrl()}${orderPath}&payment=paid`, 303);
  } catch (error) {
    console.error("[payment-callback]", error);
    return NextResponse.redirect(`${appUrl()}${orderPath}&payment=error`, 303);
  }
}

/** Some gateways probe the callback URL with GET; never treat that as a payment. */
export async function GET() {
  return NextResponse.redirect(`${appUrl()}/checkout?payment=invalid`, 303);
}
