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

/**
 * The public test credentials SSLCommerz documents for integration testing.
 * They move real sandbox money — never a real card — and cannot take live
 * payments, so they are safe as an explicit, opt-in default.
 */
const SANDBOX_PUBLIC = { storeId: "testbox", storePassword: "qwerty" };

export type PaymentMode = "off" | "test" | "live";

/**
 * off  — no credentials, checkout offers cash on delivery only.
 * test — SSLCommerz sandbox (their public testbox account, or your own sandbox store).
 * live — real money; requires SSLCOMMERZ_LIVE=true *and* your own store id/password.
 */
export function paymentMode(): PaymentMode {
  const storeId = optionalEnv("SSLCOMMERZ_STORE_ID");
  const storePassword = optionalEnv("SSLCOMMERZ_STORE_PASSWORD");
  const wantsLive = optionalEnv("SSLCOMMERZ_LIVE") === "true";

  if (wantsLive && storeId && storePassword) return "live";
  if ((storeId && storePassword) || optionalEnv("SSLCOMMERZ_SANDBOX") === "true") return "test";
  return "off";
}

export function isPaymentConfigured(): boolean {
  return paymentMode() !== "off";
}

/** Human label for admin screens and the public config probe. */
export function paymentModeLabel(): string {
  const mode = paymentMode();
  if (mode === "live") return "live";
  if (mode === "test") {
    const ownStore = Boolean(optionalEnv("SSLCOMMERZ_STORE_ID"));
    return ownStore ? "test (your sandbox store)" : "test (SSLCommerz testbox)";
  }
  return "cod-only";
}

export function paymentCredentials(): PaymentCredentials {
  const mode = paymentMode();
  const hasOwnStore = Boolean(optionalEnv("SSLCOMMERZ_STORE_ID") && optionalEnv("SSLCOMMERZ_STORE_PASSWORD"));
  const sandbox = mode !== "live";
  return {
    storeId: hasOwnStore ? requiredEnv("SSLCOMMERZ_STORE_ID", "Payment gateway store ID") : SANDBOX_PUBLIC.storeId,
    storePassword: hasOwnStore
      ? requiredEnv("SSLCOMMERZ_STORE_PASSWORD", "Payment gateway store password")
      : SANDBOX_PUBLIC.storePassword,
    sandbox,
    // `||`, not `??` — an unset optional env reads as "" and must fall through.
    baseUrl:
      optionalEnv("SSLCOMMERZ_API_BASE") ||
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
 * Recompute the callback signature exactly as SSLCommerz documents it
 * (developer.sslcommerz.com → "Validate Payment with IPN"):
 *
 *   1. read `verify_key` — a comma-separated list of the field names that are signed
 *   2. take those fields from the payload, add store_passwd = md5(store password)
 *   3. sort all keys ascending
 *   4. build "k1=v1&k2=v2&..." (dropping missing values) and md5 it
 *
 * Returns null when the callback carries no verify_key/verify_sign, so the caller
 * decides whether an unsigned callback is acceptable (it never is for a payment).
 */
export function expectedVerifySign(
  payload: Record<string, string>,
  credentials: PaymentCredentials = paymentCredentials(),
): string | null {
  const verifyKey = payload.verify_key;
  if (!verifyKey) return null;

  const fields: Record<string, string> = {};
  for (const key of verifyKey.split(",")) {
    const name = key.trim();
    if (name && payload[name] !== undefined) fields[name] = payload[name];
  }
  fields.store_passwd = crypto.createHash("md5").update(credentials.storePassword).digest("hex");

  const canonical = Object.keys(fields)
    .sort()
    .map((key) => `${key}=${fields[key]}`)
    .join("&");

  return crypto.createHash("md5").update(canonical).digest("hex");
}

/**
 * Verify a payment before treating it as successful.
 *
 * Two independent checks, because neither alone is sufficient:
 *  1. Signature check — recompute `verify_sign` over the fields named in
 *     `verify_key` (see expectedVerifySign above). Catches a tampered amount.
 *  2. Server-side validation call — ask the gateway what it actually recorded for
 *     this transaction (`val_id`). This is the authoritative confirmation and is
 *     what protects against replayed or partial callbacks.
 *
 * An unsigned callback (no verify_key/verify_sign) is rejected: the reference
 * implementation treats a missing signature as forged, and so do we.
 */
export async function verifyPayment(
  payload: Record<string, string>,
  credentials: PaymentCredentials = paymentCredentials(),
): Promise<{ verified: boolean; reason?: string; amount?: number; transactionId?: string }> {
  const { val_id: valId, tran_id: tranId, amount, verify_sign: verifySign, verify_key: verifyKey } = payload;

  if (!valId || !tranId || !amount) {
    return { verified: false, reason: "Callback is missing val_id, tran_id or amount." };
  }

  if (!verifySign || !verifyKey) {
    return { verified: false, reason: "Callback carries no verify_sign/verify_key." };
  }
  const expected = expectedVerifySign(payload, credentials);
  if (!expected || expected !== verifySign) {
    return { verified: false, reason: "Callback signature mismatch." };
  }
  if (payload.status && payload.status !== "VALID" && payload.status !== "VALIDATED") {
    return { verified: false, reason: `Callback status was ${payload.status}.` };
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
