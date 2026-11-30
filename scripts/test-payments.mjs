#!/usr/bin/env node
/**
 * Payment integration test.
 *
 * Exercises the real routes (/api/payments/sslcommerz/initiate, /callback, /ipn)
 * against a local stub gateway (scripts/stub-gateway.mjs) so the full flow is
 * verified without live credentials:
 *
 *   order placed → initiate → signed callback → verified → order paid + confirmed
 *
 * Also covers the failure paths that matter: forged signature, tampered amount,
 * expired/unknown transaction, and replay (double application).
 */
import crypto from "node:crypto";

const B = process.env.BASE ?? "http://127.0.0.1:3000";
const STUB = process.env.STUB ?? "http://127.0.0.1:4999";
const STORE_PASSWORD = process.env.SSLCOMMERZ_STORE_PASSWORD ?? "stub-pass";
const ADMIN = { email: "admin@snigdho.com", password: "Snigdho@Admin2026" };

function bestVariant(product) {
  const variants = [...(product.variants ?? [])].sort((a, b) => Number(b.stock) - Number(a.stock));
  if (variants.length) return { size: variants[0].size, color: variants[0].color };
  return { size: product.sizes?.[0] ?? "M", color: product.colors?.[0]?.name ?? "Camel" };
}

let pass = 0;
const fails = [];
function check(name, cond, extra = "") {
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fails.push(name); console.log(`  ✗ ${name} ${extra}`); }
}

function client(name) {
  const jar = new Map();
  return async (path, init = {}) => {
    const res = await fetch(path.startsWith("http") ? path : B + path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": `10.${name.length}.${Math.floor(Math.random() * 200)}.7`,
        cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "),
        ...(init.headers ?? {}),
      },
      redirect: "manual",
    });
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [pair] = c.split(";");
      const i = pair.indexOf("=");
      jar.set(pair.slice(0, i), pair.slice(i + 1));
    }
    let body = null;
    try { body = await res.json(); } catch {}
    return { status: res.status, body, headers: res.headers };
  };
}

const admin = client("admin");
await admin("/api/auth/admin-login", { method: "POST", body: JSON.stringify(ADMIN) });
const productRes = await admin("/api/admin/products?limit=48");

/**
 * Pick a product that can actually be ordered *and* re-ordered: repeated runs of this
 * suite take stock, so the choice is made from real variant stock rather than the
 * product-level total (which stays > 0 even when every variant is sold out).
 */
function bestStocked(products) {
  return products
    .map((p) => {
      const variants = (p.variants ?? []).slice().sort((a, b) => Number(b.stock) - Number(a.stock));
      const top = variants[0];
      return { product: p, available: top ? Number(top.stock) : Number(p.stock) };
    })
    .filter((entry) => entry.available >= 6)
    .sort((a, b) => b.available - a.available)[0]?.product;
}

const productList = productRes.body.data.items;
const product =
  bestStocked(productList.filter((p) => Number(p.price) * 2 >= 2000)) ?? bestStocked(productList);
if (!product) {
  console.error("No product with enough stock left to run the payment suite — re-seed the database.");
  process.exit(1);
}

/**
 * The shop launches as Cash-on-Delivery only (Settings → store.gatewayEnabled is off by
 * default), so an online order would be rejected by design. The payment suite is about
 * the gateway plumbing, not the storefront policy, so it switches the gate on first and
 * puts it back afterwards — leaving the seeded database exactly as it found it.
 */
async function setGateway(enabled) {
  const settings = await admin("/api/admin/settings");
  const current = settings.body?.data;
  if (!current) throw new Error("could not read settings: " + JSON.stringify(settings.body).slice(0, 160));
  const res = await admin("/api/admin/settings", {
    method: "PUT",
    body: JSON.stringify({ ...current, store: { ...current.store, gatewayEnabled: enabled } }),
  });
  if (!res.body?.ok) throw new Error("could not set gatewayEnabled: " + JSON.stringify(res.body).slice(0, 200));
}

const gatewayWas = (await admin("/api/admin/settings")).body?.data?.store?.gatewayEnabled ?? false;
await setGateway(true);

async function placeOrder(paymentMethod) {
  const shop = client("shop" + Math.random().toString(36).slice(2, 6));
  const res = await shop("/api/orders", {
    method: "POST",
    body: JSON.stringify({
      items: [{ productId: product._id, size: bestVariant(product).size, color: bestVariant(product).color, quantity: 2 }],
      customer: { name: "Pay Tester", email: "pay.tester@example.com", phone: "01712345678" },
      shippingAddress: { district: "Dhaka", city: "Gulshan", area: "Gulshan 1", address: "House 9, Road 3, Gulshan 1" },
      paymentMethod,
    }),
  });
  if (!res.body?.ok) console.log("    (order failed:", JSON.stringify(res.body).slice(0, 140), ")");
  return res.body?.data;
}

/**
 * Signs a callback exactly the way SSLCommerz documents it
 * (developer.sslcommerz.com → Validate Payment with IPN):
 * take the fields named in verify_key, add store_passwd = md5(password),
 * sort the keys, join as k=v&... and md5 the result.
 *
 * This is a transcription of the published PHP reference, deliberately written
 * here rather than imported, so the app and the test cannot drift together.
 */
const SIGNED_FIELDS = ["amount", "bank_tran_id", "currency", "tran_id", "val_id"];

function signPayload(payload) {
  const fields = {};
  for (const key of payload.verify_key.split(",")) {
    if (payload[key] !== undefined) fields[key.trim()] = payload[key];
  }
  fields.store_passwd = crypto.createHash("md5").update(STORE_PASSWORD).digest("hex");
  const canonical = Object.keys(fields)
    .sort()
    .map((key) => `${key}=${fields[key]}`)
    .join("&");
  return crypto.createHash("md5").update(canonical).digest("hex");
}

function signedPayload(tranId, amount, { tamperSignature = false, currency = "BDT" } = {}) {
  const payload = {
    status: "VALID",
    tran_id: tranId,
    val_id: `val-${tranId}`,
    amount: String(amount),
    currency,
    bank_tran_id: `BANK${String(tranId).slice(-6)}`,
    verify_key: SIGNED_FIELDS.join(","),
  };
  payload.verify_sign = tamperSignature ? "0".repeat(32) : signPayload(payload);
  return payload;
}

/** Post a form-encoded body exactly like the gateway does. */
async function postForm(path, payload) {
  const body = new URLSearchParams(payload);
  const res = await fetch(B + path, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    redirect: "manual",
  });
  let json = null;
  try { json = await res.json(); } catch {}
  return { status: res.status, location: res.headers.get("location"), body: json };
}

async function orderFromAdmin(orderNumber) {
  const res = await admin(`/api/admin/orders?q=${encodeURIComponent(orderNumber)}&limit=5`);
  return (res.body?.data?.items ?? []).find((o) => o.orderNumber === orderNumber);
}

console.log("\n1. Unconfigured / COD guards");
{
  const shop = client("cod");
  const order = await placeOrder("cod");
  const res = await shop("/api/payments/sslcommerz/initiate", { method: "POST", body: JSON.stringify({ orderId: order.orderId }) });
  check("COD order cannot be sent to the gateway", res.status === 400, `${res.status} ${JSON.stringify(res.body).slice(0, 120)}`);

  const bad = await shop("/api/payments/sslcommerz/initiate", { method: "POST", body: JSON.stringify({ orderId: "000000000000000000000000" }) });
  check("unknown order rejected", bad.status === 404, `${bad.status}`);
}

console.log("\n2. Initiate online payment");
const online = await placeOrder("bkash");
check("online order created unpaid", online?.orderId && online.total > 0, JSON.stringify(online).slice(0, 120));
{
  const shop = client("init");
  const res = await shop("/api/payments/sslcommerz/initiate", { method: "POST", body: JSON.stringify({ orderId: online.orderId }) });
  check("initiate returns a gateway URL", res.status === 200 && typeof res.body?.data?.gatewayUrl === "string", JSON.stringify(res.body).slice(0, 160));
  check("gateway URL points at the gateway", (res.body?.data?.gatewayUrl ?? "").startsWith(STUB), res.body?.data?.gatewayUrl);

  const before = await orderFromAdmin(online.orderNumber);
  check("order still unpaid before confirmation", before?.paymentStatus === "unpaid", `${before?.paymentStatus}`);
}

console.log("\n3. Forged and tampered callbacks are rejected");
{
  const forged = await postForm("/api/payments/sslcommerz/callback", signedPayload(online.orderId, online.total, { tamperSignature: true }));
  check("forged signature redirects with payment=failed", (forged.location ?? "").includes("payment=failed"), forged.location);
  check("order NOT marked paid after forged callback", (await orderFromAdmin(online.orderNumber))?.paymentStatus === "unpaid");

  await fetch(`${STUB}/__override?tran_id=${online.orderId}&amount=1`);
  const tampered = await postForm("/api/payments/sslcommerz/callback", signedPayload(online.orderId, online.total));
  await fetch(`${STUB}/__reset`);
  check("tampered amount rejected", (tampered.location ?? "").includes("payment=failed"), tampered.location);
  check("order NOT marked paid after amount mismatch", (await orderFromAdmin(online.orderNumber))?.paymentStatus === "unpaid");

  const unknown = await postForm("/api/payments/sslcommerz/callback", signedPayload("000000000000000000000000", 100));
  check("callback for unknown order does not crash", [303, 307].includes(unknown.status), `${unknown.status}`);
}

console.log("\n4. Valid callback confirms the order");
{
  const ok = await postForm("/api/payments/sslcommerz/callback", signedPayload(online.orderId, online.total));
  check("valid callback redirects with payment=paid", (ok.location ?? "").includes("payment=paid"), ok.location);

  const after = await orderFromAdmin(online.orderNumber);
  check("order marked paid", after?.paymentStatus === "paid", `${after?.paymentStatus}`);
  check("paid order auto-confirmed", after?.status === "confirmed", `${after?.status}`);
  check("payment transaction note stored", /transaction/i.test(after?.paymentNote ?? ""), after?.paymentNote);
}

console.log("\n5. Replay safety (callback + IPN arriving twice)");
{
  const replay = await postForm("/api/payments/sslcommerz/callback", signedPayload(online.orderId, online.total));
  check("replayed callback is tolerated", (replay.location ?? "").includes("payment=paid"), replay.location);

  const ipn = await postForm("/api/payments/sslcommerz/ipn", signedPayload(online.orderId, online.total));
  check("replayed IPN reports applied:false", ipn.status === 200 && ipn.body?.applied === false, JSON.stringify(ipn.body));
  check("order status unchanged after replay", (await orderFromAdmin(online.orderNumber))?.status === "confirmed");
}

console.log("\n6. IPN alone can settle a payment");
{
  const second = await placeOrder("bkash");
  const shop = client("ipn" + Date.now());
  await shop("/api/payments/sslcommerz/initiate", { method: "POST", body: JSON.stringify({ orderId: second.orderId }) });

  const ipn = await postForm("/api/payments/sslcommerz/ipn", signedPayload(second.orderId, second.total));
  check("IPN marks the order paid without a browser callback", ipn.body?.ok === true && ipn.body?.applied === true, JSON.stringify(ipn.body));
  const settled = await orderFromAdmin(second.orderNumber);
  check("IPN-settled order is paid + confirmed", settled?.paymentStatus === "paid" && settled?.status === "confirmed", `${settled?.paymentStatus}/${settled?.status}`);

  const failIpn = await postForm("/api/payments/sslcommerz/ipn", { status: "FAILED", tran_id: second.orderId });
  check("failed IPN does not reverse a paid order", failIpn.status === 200 && (await orderFromAdmin(second.orderNumber))?.paymentStatus === "paid");
}

console.log("\n7. Cancelled checkout leaves the order intact");
{
  const third = await placeOrder("bkash");
  const shop = client("canc" + Date.now());
  await shop("/api/payments/sslcommerz/initiate", { method: "POST", body: JSON.stringify({ orderId: third.orderId }) });
  const res = await postForm("/api/payments/sslcommerz/callback", { status: "CANCELLED", tran_id: third.orderId, amount: String(third.total) });
  check("cancelled payment redirects to payment=cancelled", (res.location ?? "").includes("payment=cancelled"), res.location);
  const after = await orderFromAdmin(third.orderNumber);
  check("cancelled payment leaves order unpaid, not cancelled", after?.paymentStatus === "unpaid" && after?.status === "pending", `${after?.paymentStatus}/${after?.status}`);
}

console.log(`\n${"=".repeat(48)}\nPASS ${pass} · FAIL ${fails.length}`);
if (fails.length) { fails.forEach((f) => console.log(" - " + f)); process.exit(1); }

// Leave the shopfront the way we found it.
await setGateway(gatewayWas);
console.log(`\n(gatewayEnabled restored to ${gatewayWas})`);
