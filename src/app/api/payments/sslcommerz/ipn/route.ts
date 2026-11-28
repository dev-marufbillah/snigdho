import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/connect";
import { Order } from "@/models";
import { paymentCredentials, verifyPayment } from "@/lib/payments/sslcommerz";
import { applyPaymentOutcome } from "@/services/payments";

/**
 * Instant Payment Notification.
 *
 * Server-to-server confirmation, so an order still gets marked paid even if the
 * shopper closes the browser before the redirect completes. Same verification
 * path as the callback and the same idempotent outcome application, so the two
 * can arrive in any order without double-applying.
 */
export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  const payload: Record<string, string> = {};

  if (contentType.includes("application/json")) {
    Object.assign(payload, (await request.json()) as Record<string, string>);
  } else {
    const form = await request.formData();
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") payload[key] = value;
    }
  }

  const orderId = payload.tran_id;
  if (!orderId) return NextResponse.json({ ok: false, error: "missing tran_id" }, { status: 400 });

  await connectDB();
  const order = await Order.findById(orderId).select("_id").lean();
  if (!order) return NextResponse.json({ ok: false, error: "unknown order" }, { status: 404 });

  if (payload.status !== "VALID" && payload.status !== "VALIDATED") {
    await applyPaymentOutcome({
      orderId,
      outcome: payload.status === "CANCELLED" ? "cancelled" : "failed",
      reason: payload.status,
    });
    return NextResponse.json({ ok: true, applied: false });
  }

  try {
    const verification = await verifyPayment(payload, paymentCredentials());
    if (!verification.verified) {
      return NextResponse.json({ ok: false, error: verification.reason ?? "verification failed" }, { status: 400 });
    }
    const result = await applyPaymentOutcome({
      orderId,
      outcome: "paid",
      amount: verification.amount,
      transactionId: verification.transactionId,
    });
    if (!result.applied && result.paymentStatus !== "paid") {
      return NextResponse.json({ ok: false, applied: false, error: result.reason ?? "not applied" }, { status: 409 });
    }
    return NextResponse.json({ ok: true, applied: result.applied });
  } catch (error) {
    console.error("[payment-ipn]", error);
    return NextResponse.json({ ok: false, error: "verification error" }, { status: 500 });
  }
}
