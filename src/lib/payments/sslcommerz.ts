import "server-only";
import crypto from "node:crypto";
import { requiredEnv, optionalEnv } from "@/lib/env";

/**
 * SSLCommerz hosted-checkout client (Bangladesh: cards, bKash, Nagad, Rocket,
 * bank transfer — all inside the gateway's own page, so this app never touches
 * card data).
 *
 * Sandbox by default. Set SSLCOMMERZ_LIVE=true only after the account is live.
 *
 * The API base is configurable so the integration can be exercised against a
 * local stub gateway in tests — the request/response contract is identical.
 */

export type PaymentGateway = "sslcommerz";

export interface PaymentCredentials {
  storeId: string;
  storePassword: string;
  sandbox: boolean;
  baseUrl: string;
}

export interface InitiatePaymentInput {
  orderId: string;
  orderNumber: string;
  amount: number;
  customer: { name: string; email?: string; phone: string };
  shippingAddress: { city: string; area?: string; address: string; district: string };
  items: { name: string; quantity: number; price: number }[];
}

export interface InitiatePaymentResult {
  gatewayUrl: string;
}

export function isPaymentConfigured(): boolean {
  return Boolean(optionalEnv("SSLCOMMERZ_STORE_ID") && optionalEnv("SSLCOMMERZ_STORE_PASSWORD"));
}

export function paymentCredentials(): PaymentCredentials {
  const sandbox = optionalEnv("SSLCOMMERZ_LIVE") !== "true";
  return {
    storeId: requiredEnv("SSLCOMMERZ_STORE_ID", "Payment gateway store ID"),
    storePassword: requiredEnv("SSLCOMMERZ_STORE_PASSWORD", "Payment gateway store password"),
    sandbox,
    baseUrl:
      optionalEnv("SSLCOMMERZ_API_BASE") ??
      (sandbox ? "https://sandbox.sslcommerz.com" : "https://securepay.sslcommerz.com"),
  };
}

function callbackBase(): string {
  return requiredEnv("NEXT_PUBLIC_APP_URL", "Public app URL").replace(/\/$/, "");
}

/**
 * Start a hosted checkout session. Returns the gateway URL the browser must be
 * redirected to. Amount is sent in BDT as a decimal string with 2 places.
 */
export async function initiatePayment(
  input: InitiatePaymentInput,
  credentials: PaymentCredentials = paymentCredentials(),
): Promise<InitiatePaymentResult> {
  const body = new URLSearchParams({
    store_id: credentials.storeId,
    store_passwd: credentials.storePassword,
    total_amount: input.amount.toFixed(2),
    currency: "BDT",
    tran_id: input.orderId,
    success_url: `${callbackBase()}/api/payments/sslcommerz/callback`,
    fail_url: `${callbackBase()}/api/payments/sslcommerz/callback`,
    cancel_url: `${callbackBase()}/api/payments/sslcommerz/callback`,
    ipn_url: `${callbackBase()}/api/payments/sslcommerz/ipn`,
    cus_name: input.customer.name,
    cus_email: input.customer.email ?? "customer@snigdho.com",
    cus_add1: input.shippingAddress.address,
    cus_city: input.shippingAddress.city,
    cus_state: input.shippingAddress.district,
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: input.customer.phone,
    ship_name: input.customer.name,
    ship_add1: input.shippingAddress.address,
    ship_city: input.shippingAddress.city,
    ship_state: input.shippingAddress.district,
    ship_postcode: "1000",
    ship_country: "Bangladesh",
    num_of_item: String(input.items.reduce((sum, item) => sum + item.quantity, 0)),
    product_name: input.items.map((item) => item.name).join(", ").slice(0, 250),
    product_category: "fashion",
    product_profile: "general",
    shipping_method: "Courier",
    value_a: input.orderNumber,
  });

  const res = await fetch(`${credentials.baseUrl}/gwprocess/v4/api.php`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Payment gateway responded with HTTP ${res.status}.`);
  }

  const json = (await res.json()) as { status?: string; GatewayPageURL?: string; failedreason?: string };
  if (json.status !== "SUCCESS" || !json.GatewayPageURL) {
    throw new Error(json.failedreason ?? "The payment gateway rejected the request.");
  }
  return { gatewayUrl: json.GatewayPageURL };
}

/**
 * Verify a payment before treating it as successful.
 *
 * Two independent checks, because neither alone is sufficient:
 *  1. Signature check — SSLCommerz sends `verify_sign` = md5(storePasswd + amount
 *     + currency + tran_id) and `verify_key`. Without this, anyone could POST a
 *     fake success.
 *  2. Server-side validation call — ask the gateway what it actually recorded for
 *     this transaction (`val_id`). This is the authoritative confirmation and is
 *     what protects against replayed or partial callbacks.
 */
export async function verifyPayment(
  payload: Record<string, string>,
  credentials: PaymentCredentials = paymentCredentials(),
): Promise<{ verified: boolean; reason?: string; amount?: number; transactionId?: string }> {
  const { val_id: valId, tran_id: tranId, amount, currency, verify_sign: verifySign, verify_key: verifyKey } = payload;

  if (!valId || !tranId || !amount) {
    return { verified: false, reason: "Callback is missing val_id, tran_id or amount." };
  }

  if (verifySign && verifyKey) {
    const expected = crypto
      .createHash("md5")
      .update(`${credentials.storePassword}${amount}${currency ?? "BDT"}${tranId}`)
      .digest("hex");
    if (expected !== verifySign) {
      return { verified: false, reason: "Callback signature mismatch." };
    }
  }

  const url =
    `${credentials.baseUrl}/validator/api/validationserverAPI.php` +
    `?val_id=${encodeURIComponent(valId)}&store_id=${encodeURIComponent(credentials.storeId)}` +
    `&store_passwd=${encodeURIComponent(credentials.storePassword)}&format=json`;

  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return { verified: false, reason: `Validation call failed with HTTP ${res.status}.` };

  const json = (await res.json()) as {
    status?: string;
    amount?: string;
    currency?: string;
    tran_id?: string;
    bank_tran_id?: string;
  };

  if (json.status !== "VALID" && json.status !== "VALIDATED") {
    return { verified: false, reason: `Gateway status was ${json.status ?? "unknown"}.` };
  }
  if (json.tran_id && json.tran_id !== tranId) {
    return { verified: false, reason: "Transaction id does not match the order." };
  }

  return {
    verified: true,
    amount: Number(json.amount ?? amount),
    transactionId: json.bank_tran_id ?? valId,
  };
}
