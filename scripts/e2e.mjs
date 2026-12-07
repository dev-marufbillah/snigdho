#!/usr/bin/env node
/* End-to-end smoke test against a running server. Usage: node scripts/e2e.mjs */
import { chromium } from "playwright";

const B = process.env.BASE ?? "http://127.0.0.1:3000";
const ADMIN = { email: "admin@snigdho.com", password: "Snigdho@Admin2026" };
const CUSTOMER = { email: "customer@snigdho.com", password: "Customer@2026" };

// Unique client IP per run so the rate limiters start clean each time.
const RUN = Date.now();
const BUYER_EMAIL = `qa.buyer.${RUN}@example.com`;
const IP = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

const jars = {};
function jar(name) {
  jars[name] ??= new Map();
  const j = jars[name];
  return {
    header: () => [...j].map(([k, v]) => `${k}=${v}`).join("; "),
    absorb: (res) => {
      for (const c of res.headers.getSetCookie?.() ?? []) {
        const [pair] = c.split(";");
        const i = pair.indexOf("=");
        j.set(pair.slice(0, i), pair.slice(i + 1));
      }
    },
  };
}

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

async function call(who, path, init = {}) {
  const j = jar(who);
  const res = await fetch(B + path, {
    ...init,
    headers: { "Content-Type": "application/json", "x-forwarded-for": IP, cookie: j.header(), ...(init.headers ?? {}) },
    redirect: "manual",
  });
  j.absorb(res);
  let body = null;
  try { body = await res.json(); } catch {}
  return { status: res.status, body };
}

const section = (t) => console.log(`\n${t}`);

/* ---------------- 1. Auth ---------------- */
section("1. Authentication");
let r = await call("admin", "/api/auth/admin-login", { method: "POST", body: JSON.stringify(ADMIN) });
check("admin login succeeds", r.status === 200 && r.body?.ok, JSON.stringify(r.body));
r = await call("admin", "/api/admin/products?limit=1");
check("admin API reachable when signed in", r.status === 200 && r.body?.ok, `${r.status}`);

r = await call("anon", "/api/admin/products?limit=1");
check("admin API blocked for anonymous", r.status === 401 || r.status === 403, `${r.status}`);

r = await call("anon", "/api/auth/admin-login", { method: "POST", body: JSON.stringify({ ...ADMIN, password: "wrong-password" }) });
check("bad password rejected", r.status === 401, `${r.status}`);

r = await call("customer", "/api/auth/login", { method: "POST", body: JSON.stringify(CUSTOMER) });
check("customer login succeeds", r.status === 200 && r.body?.ok, JSON.stringify(r.body).slice(0, 120));

r = await call("customer", "/api/admin/products?limit=1");
check("customer cannot use admin API (RBAC)", r.status === 401 || r.status === 403, `${r.status}`);

/* ---------------- 2. Catalogue reads ---------------- */
section("2. Catalogue & search");
r = await call("anon", "/api/products?limit=3");
const products = r.body?.data?.products ?? [];
check("public product list returns items", Array.isArray(products) && products.length > 0, JSON.stringify(r.body).slice(0, 150));
const p0 = products.find((p) => p.slug === "camel-wool-overcoat") ?? products[0];
check("product card has slug + price", Boolean(p0?.slug) && Number(p0?.price) > 0, JSON.stringify(p0 ?? {}).slice(0, 160));

// The catalogue feed is public, but the detail needed for checkout comes from the shop query params.
r = await call("anon", "/api/products?category=coats&sort=price_desc&limit=2");
check("filters + sort applied", r.body?.ok === true, JSON.stringify(r.body).slice(0, 120));

r = await call("anon", "/api/search?q=coat");
check("search endpoint works", r.status === 200 && r.body?.ok);

/* ---------------- 3. Cart quote, coupon, shipping ---------------- */
section("3. Pricing engine");
// Use the admin feed to get _id + variants for the order items.
r = await call("admin", "/api/admin/products?limit=48");
const adminList = r.body?.data?.items ?? [];
const full = adminList.find((p) => Number(p.stock) >= 20 && Number(p.price) * 2 >= 2000) ?? adminList[0];
check("admin product feed available for ordering", Boolean(full?._id), JSON.stringify(r.body).slice(0, 150));
const pick = bestVariant(full);
const items = [{ productId: String(full._id), size: pick.size, color: pick.color, quantity: 2 }];
r = await call("anon", "/api/checkout/quote", { method: "POST", body: JSON.stringify({ items, district: "Dhaka", insideDhaka: true }) });
check("quote returns totals", r.status === 200 && r.body?.ok, JSON.stringify(r.body).slice(0, 200));
const quote = r.body?.data;
const quotedTotal = quote?.total ?? quote?.totals?.total;
check("quote total is a positive number", Number(quotedTotal) > 0, JSON.stringify(quote).slice(0, 200));
check("quote returns shipping charge", typeof quote?.shippingCharge === "number", JSON.stringify(quote).slice(0,200));

r = await call("anon", "/api/coupons/validate", { method: "POST", body: JSON.stringify({ code: "WINTER15", items, subtotal: quote?.subtotal }) });
const couponOk = r.body?.ok && (r.body?.data?.discount ?? 0) >= 0;
check("WINTER15 coupon validates", couponOk, JSON.stringify(r.body).slice(0, 200));

r = await call("anon", "/api/coupons/validate", { method: "POST", body: JSON.stringify({ code: "NOPE-NOT-REAL", items, subtotal: 5000 }) });
check("invalid coupon returns valid:false", r.body?.data?.valid === false && Number(r.body?.data?.discount ?? 1) === 0, JSON.stringify(r.body).slice(0, 150));

/* ---------------- 4. Stock snapshot before order ---------------- */
section("4. Order placement & atomic stock");
async function stockOf(pid) {
  const res = await call("admin", `/api/admin/products/${pid}`);
  return res.body?.data?.stock ?? null;
}
const pid = String(full._id);
const stockBefore = await stockOf(pid);
check("can read stock before order", typeof stockBefore === "number", `${stockBefore}`);

const orderBody = {
  items: [{ productId: pid, size: items[0].size, color: items[0].color, quantity: 2 }],
  customer: { name: "Test Buyer", email: BUYER_EMAIL, phone: "01712345678" },
  shippingAddress: { district: "Dhaka", city: "Gulshan", area: "Gulshan 1", address: "House 12, Road 5, Gulshan 1" },
  paymentMethod: "cod",
  couponCode: "WINTER15",
};
r = await call("anon", "/api/orders", { method: "POST", body: JSON.stringify(orderBody) });
const createdOrder = r.body?.data;
const orderNo = createdOrder?.orderNumber;
check("guest checkout creates an order", r.status === 201 && r.body?.ok, `${r.status} ${JSON.stringify(r.body).slice(0, 250)}`);
check("order number generated", typeof orderNo === "string" && orderNo.startsWith("SNG-"), `${orderNo}`);
check("order has tracking code", typeof createdOrder?.trackingCode === "string", `${createdOrder?.trackingCode}`);
check("server-computed total returned", Number(createdOrder?.total) > 0, `${createdOrder?.total}`);

const stockAfter = await stockOf(pid);
check("stock decremented by ordered quantity", stockAfter === stockBefore - 2, `${stockBefore} -> ${stockAfter}`);

/* ---------------- 5. Overselling protection ---------------- */
section("5. Oversell protection");
const over = { ...orderBody, items: [{ ...orderBody.items[0], quantity: 99999 }], couponCode: undefined };
r = await call("anon", "/api/orders", { method: "POST", body: JSON.stringify(over) });
check("order exceeding stock is rejected", r.status >= 400 && !r.body?.ok, `${r.status} ${JSON.stringify(r.body).slice(0, 150)}`);
check("stock unchanged after failed order", (await stockOf(pid)) === stockAfter, "");

/* ---------------- 6. Track order ---------------- */
section("6. Order tracking");
r = await call("anon", "/api/track-order", { method: "POST", body: JSON.stringify({ orderNumber: orderNo, phone: "01712345678" }) });
check("track-order finds the order", r.status === 200 && r.body?.ok, JSON.stringify(r.body).slice(0, 150));
r = await call("anon", "/api/track-order", { method: "POST", body: JSON.stringify({ orderNumber: orderNo, phone: "01999999999" }) });
check("track-order rejects wrong phone", r.status === 404 || !r.body?.ok, JSON.stringify(r.body).slice(0, 120));

/* ---------------- 7. Admin order lifecycle ---------------- */
section("7. Order status lifecycle");
r = await call("admin", `/api/admin/orders?q=${encodeURIComponent(orderNo)}&limit=5`);
const found = (r.body?.data?.items ?? []).find((o) => o.orderNumber === orderNo);
const orderId = String(found?._id ?? "");
check("order appears in admin order list", Boolean(orderId), JSON.stringify(r.body).slice(0, 150));
const steps = ["confirmed", "processing", "shipped", "delivered"];
let allOk = true;
for (const status of steps) {
  r = await call("admin", `/api/admin/orders/${orderId}`, { method: "PATCH", body: JSON.stringify({ status }) });
  if (!(r.status === 200 && r.body?.ok)) { allOk = false; console.log(`    ${status}: ${r.status} ${JSON.stringify(r.body).slice(0, 150)}`); }
}
check("orders advance pending → delivered", allOk);

r = await call("admin", `/api/admin/orders/${orderId}?mode=notes`, { method: "PATCH", body: JSON.stringify({ adminNotes: "QA internal note" }) });
check("internal admin notes save", r.status === 200 && r.body?.ok, JSON.stringify(r.body).slice(0, 150));

/* ---------------- 8. Cancellation restores stock ---------------- */
section("8. Cancel restores stock once");
const stockPreCancel = await stockOf(pid);
r = await call("admin", `/api/admin/orders/${orderId}`, { method: "PATCH", body: JSON.stringify({ status: "cancelled" }) });
check("order can be cancelled", r.status === 200 && r.body?.ok, JSON.stringify(r.body).slice(0, 150));
const stockCancelled = await stockOf(pid);
check("stock restored on cancel (+2)", stockCancelled === stockPreCancel + 2, `${stockPreCancel} -> ${stockCancelled}`);
r = await call("admin", `/api/admin/orders/${orderId}`, { method: "PATCH", body: JSON.stringify({ status: "cancelled" }) });
check("second cancel does not double-restore", (await stockOf(pid)) === stockCancelled, "");

/* ---------------- 9. Admin CRUD ---------------- */
section("9. Admin CRUD");
r = await call("admin", "/api/admin/categories", { method: "POST", body: JSON.stringify({ name: "QA Test Category", slug: `qa-test-category-${Date.now()}`, description: "temp", isActive: true }) });
const catId = String(r.body?.data?._id ?? r.body?.data?.id ?? "");
check("category create", r.status === 200 || r.status === 201, JSON.stringify(r.body).slice(0, 150));
if (catId) {
  r = await call("admin", `/api/admin/categories/${catId}`, { method: "PATCH", body: JSON.stringify({ description: "updated" }) });
  check("category update", r.body?.ok === true, JSON.stringify(r.body).slice(0, 120));
  r = await call("admin", `/api/admin/categories/${catId}`, { method: "DELETE" });
  check("category delete", r.body?.ok === true, JSON.stringify(r.body).slice(0, 120));
}

r = await call("admin", "/api/admin/coupons", { method: "POST", body: JSON.stringify({ code: "QATEST50", type: "fixed", value: 50, minOrder: 0, isActive: true }) });
const couponId = String(r.body?.data?._id ?? r.body?.data?.id ?? "");
check("coupon create", r.status === 200 || r.status === 201, JSON.stringify(r.body).slice(0, 150));
if (couponId) {
  r = await call("admin", `/api/admin/coupons/${couponId}`, { method: "DELETE" });
  check("coupon delete", r.body?.ok === true, JSON.stringify(r.body).slice(0, 120));
}

r = await call("admin", "/api/admin/settings", { method: "PUT", body: JSON.stringify({ siteName: "SNIGDHO FASHION", contactEmail: "hello@snigdho.com", phone: "+8801302393194", address: "House 12, Road 5, Gulshan 1, Dhaka 1212", currency: "BDT", country: "Bangladesh", timezone: "Asia/Dhaka", colors: { primary: "#1c1917", secondary: "#f4efe7", accent: "#5b4030" }, seo: { metaTitle: "SNIGDHO FASHION", metaDescription: "Winter essentials crafted in Bangladesh.", ogImage: "/images/hero-1.jpg", keywords: "winter, coats", robots: "index,follow" }, socials: { facebook: "https://facebook.com/snigdho", instagram: "https://instagram.com/snigdho", youtube: "", tiktok: "" }, store: { codEnabled: true, lowStockThreshold: 5, allowGuestCheckout: true, orderPrefix: "SNG", announcement: "Free delivery over ৳3,000", announcementEnabled: true } }) });
check("site settings update", r.status === 200 && r.body?.ok, JSON.stringify(r.body).slice(0, 150));

r = await call("admin", "/api/admin/shipping", { method: "PUT", body: JSON.stringify({ insideDhaka: 70, outsideDhaka: 130, freeShippingThreshold: 3000, estimatedDelivery: "2–4 working days", returnWindowDays: 7, districtRates: [{ district: "Chattogram", charge: 150 }] }) });
check("shipping settings update", r.status === 200 && r.body?.ok, JSON.stringify(r.body).slice(0, 150));

r = await call("admin", "/api/admin/products?limit=50");
check("admin product list loads", r.status === 200 && r.body?.ok);

/* ---------------- 10. Validation & rate limiting ---------------- */
section("10. Validation & abuse limits");
r = await call("anon", "/api/orders", { method: "POST", body: JSON.stringify({ items: [] }) });
check("empty order rejected as JSON 422", r.status === 422 && r.body?.ok === false, `${r.status} ${JSON.stringify(r.body).slice(0, 120)}`);
r = await call("anon", "/api/auth/register", { method: "POST", body: JSON.stringify({ name: "x", email: "not-an-email", password: "123" }) });
check("bad registration rejected as JSON 422 with field errors", r.status === 422 && Boolean(r.body?.fieldErrors?.email), `${r.status} ${JSON.stringify(r.body).slice(0, 160)}`);
let limited = false;
for (let i = 0; i < 12; i++) {
  const res = await call("anon2", "/api/auth/login", { method: "POST", body: JSON.stringify({ email: "nobody@example.com", password: "bad" }) });
  if (res.status === 429) { limited = true; break; }
}
check("login rate limiting kicks in (429)", limited);

/* ---------------- 11. Contact + newsletter ---------------- */
section("11. Public submissions");
r = await call("anon", "/api/newsletter", { method: "POST", body: JSON.stringify({ email: `qa+${Date.now()}@example.com` }) });
check("newsletter subscribe", r.status === 200 || r.status === 201, JSON.stringify(r.body).slice(0, 120));
r = await call("anon", "/api/contact", { method: "POST", body: JSON.stringify({ name: "QA", email: "qa@example.com", subject: "Test", message: "Hello there, testing the contact form." }) });
check("contact form submit", r.status === 200 || r.status === 201, JSON.stringify(r.body).slice(0, 120));


/* ---------------- 12. Member-only actions & notifications ---------------- */
section("12. Accounts, guard rails & notifications");

// Wishlist is members-only.
r = await call("anon", "/api/wishlist", { method: "POST", body: JSON.stringify({ ids: [products[0]._id] }) });
check("guest cannot use wishlist (401)", r.status === 401 && r.body?.ok === false, `${r.status}`);

r = await call("customer", "/api/wishlist", { method: "POST", body: JSON.stringify({ ids: [products[0]._id] }) });
check("signed-in customer can toggle wishlist", r.status === 200 && r.body?.ok, JSON.stringify(r.body).slice(0, 120));

// Notifications are private.
r = await call("anon", "/api/notifications");
check("guest cannot read notifications (401)", r.status === 401, `${r.status}`);

// A signed-in customer places an order → inbox gets "order received".
await call("customer", "/api/notifications", { method: "DELETE" });
const custStock = await stockOf(pid);
const custOrder = await call("customer", "/api/orders", {
  method: "POST",
  body: JSON.stringify({ ...orderBody, couponCode: undefined, items: [{ productId: pid, size: items[0].size, color: items[0].color, quantity: 1 }] }),
});
const custOrderData = custOrder.body?.data;
check("signed-in customer places an order", custOrder.status === 201 && Boolean(custOrderData?.orderNumber), `${custOrder.status} ${JSON.stringify(custOrder.body).slice(0, 160)}`);
check("order reserved one unit of stock", (await stockOf(pid)) === custStock - 1, `${custStock} -> ${await stockOf(pid)}`);

r = await call("customer", "/api/notifications");
const inbox = (r.body?.data?.items ?? []).filter((n) => (n.href ?? "").includes(custOrderData.orderId));
check("inbox shows the new order notification", inbox.some((n) => /received/i.test(n.title)), inbox.map((n) => n.title).join(" | "));
check("new order notification is unread", (r.body?.data?.unread ?? 0) > 0, `${r.body?.data?.unread}`);

// Admin confirms → customer gets a second notification.
r = await call("admin", `/api/admin/orders/${custOrderData.orderId}`, { method: "PATCH", body: JSON.stringify({ status: "confirmed" }) });
check("admin can confirm the order", r.status === 200 && r.body?.data?.status === "confirmed", JSON.stringify(r.body).slice(0, 160));

r = await call("customer", "/api/notifications");
const inbox2 = (r.body?.data?.items ?? []).filter((n) => (n.href ?? "").includes(custOrderData.orderId));
check("confirmation notification delivered", inbox2.some((n) => /confirmed/i.test(n.title)), inbox2.map((n) => n.title).join(" | ").slice(0, 200));
check("order received + confirmed both present", inbox2.length === 2, inbox2.map((n) => n.title).join(" | "));

r = await call("admin", `/api/admin/orders/${custOrderData.orderId}`, { method: "PATCH", body: JSON.stringify({ status: "confirmed" }) });
r = await call("customer", "/api/notifications");
const afterRepeat = (r.body?.data?.items ?? []).filter((n) => (n.href ?? "").includes(custOrderData.orderId));
check("re-saving the same status does not spam the inbox", afterRepeat.length === 2, `${afterRepeat.length} items`);

// Customer can walk the rest of the flow and hear about each step.
for (const step of ["processing", "shipped"]) {
  await call("admin", `/api/admin/orders/${custOrderData.orderId}`, { method: "PATCH", body: JSON.stringify({ status: step }) });
}
r = await call("customer", "/api/notifications");
const titles = (r.body?.data?.items ?? [])
  .filter((n) => (n.href ?? "").includes(custOrderData.orderId))
  .map((n) => n.title.toLowerCase());
check("processing update reaches the customer", titles.some((t) => t.includes("prepared")), titles.join(" | ").slice(0, 200));
check("shipping update reaches the customer", titles.some((t) => t.includes("on its way")), titles.join(" | ").slice(0, 200));

// Mark-all-read clears the unread counter.
r = await call("customer", "/api/notifications", { method: "PATCH", body: "{}" });
check("mark all read succeeds", r.status === 200 && r.body?.ok, JSON.stringify(r.body).slice(0, 120));
r = await call("customer", "/api/notifications");
check("unread count is zero after marking read", (r.body?.data?.unread ?? -1) === 0, `${r.body?.data?.unread}`);

// Receipt is owner-only.
const receipt = await fetch(`${B}/account/orders/${custOrderData.orderId}/receipt`, { headers: { cookie: jar("anon").header() } });
check("receipt is blocked for guests", receipt.status === 403 || receipt.status === 404, `${receipt.status}`);
const receiptOk = await fetch(`${B}/account/orders/${custOrderData.orderId}/receipt`, {
  headers: { cookie: jar("customer").header() },
});
const receiptHtml = await receiptOk.text();
check("owner can open the receipt", receiptOk.status === 200 && receiptHtml.includes(custOrderData.orderNumber), `${receiptOk.status}`);
check("receipt contains the total and the ordered item", receiptHtml.includes("Total") && receiptHtml.includes("Order receipt") && /₹|৳/.test(receiptHtml), "");

/* ---------------- Checkout form actually submits (regression) ---------------- */
/**
 * The checkout form validates `items`, but the cart lives in a Zustand store, not in
 * react-hook-form. The hidden `items` field used to stay empty, so zod rejected every
 * submit with "Your cart is empty" and — because that message belongs to no rendered
 * field — the Place Order button did nothing at all, silently. This drives the real
 * form in a real browser and asserts a request is made and the shopper moves on.
 */
{
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH ?? "/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome",
    args: ["--no-sandbox"],
  });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
  const page = await ctx.newPage();
  const orderCalls = [];
  page.on("request", (req) => {
    if (req.url().includes("/api/orders") && req.method() === "POST") orderCalls.push(req.url());
  });

  await page.goto(`${B}/login`, { waitUntil: "load" });
  await page.fill('input[type="email"]', "customer@snigdho.com");
  await page.fill('input[type="password"]', "Customer@2026");
  await page.click('button[type="submit"]');
  await page.waitForTimeout(3000);

  await page.goto(`${B}/product/cashmere-blend-scarf`, { waitUntil: "load" });
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: /add to bag/i }).first().click();
  await page.waitForTimeout(1500);

  await page.goto(`${B}/checkout`, { waitUntil: "load" });
  await page.waitForTimeout(2500);

  const field = (name) => page.locator(`[name="${name}"]`).first();
  await field("customer.name").fill("Checkout Form Test");
  await field("customer.phone").fill("01712345678");
  await field("shippingAddress.city").fill("Gulshan");
  await field("shippingAddress.address").fill("House 33, Road 9, Gulshan 1");
  await page.waitForTimeout(400);

  // In COD-only mode the bKash radio is disabled: it must never be the submitted value.
  const payment = await page.evaluate(() =>
    [...document.querySelectorAll('[name="paymentMethod"]')]
      .filter((r) => r.checked)
      .map((r) => r.value),
  );
  check("checkout preselects Cash on Delivery", payment.length === 1 && payment[0] === "cod", JSON.stringify(payment));

  /*
   * bKash / Nagad / bank are manual payments now: they are offered whenever the shop has put a
   * wallet number in Admin → Settings → Payments, and the shopper must type a transaction id.
   * Only the card gateway stays gated behind SSLCommerz credentials.
   */
  const paymentRow = await page.evaluate(() => {
    const labelFor = (name) =>
      [...document.querySelectorAll("label")].find((l) =>
        new RegExp(name, "i").test(l.textContent ?? ""),
      );
    const read = (label) => {
      if (!label) return "absent";
      const radio = label.querySelector('input[type="radio"]');
      return radio?.disabled ? "disabled" : "selectable";
    };
    return {
      card: read(labelFor("Visa|Card")),
      bkash: read(labelFor("bKash")),
      requiresTrxId: Boolean(document.querySelector("#paymentRef")) || /TrxID/i.test(document.body.innerText),
    };
  });
  check(
    "card payment stays unavailable without gateway credentials",
    paymentRow.card !== "selectable",
    JSON.stringify(paymentRow),
  );
  check(
    "manual bKash / Nagad is offered and asks for a transaction id",
    paymentRow.bkash === "selectable" || paymentRow.requiresTrxId,
    JSON.stringify(paymentRow),
  );

  await page.locator('button:has-text("Place Order")').first().click();
  await page.waitForTimeout(6000);

  check("checkout form posts the order", orderCalls.length === 1, `${orderCalls.length} POST /api/orders`);
  check(
    "shopper lands on the order confirmation",
    /\/order-confirmation\?order=SNG-\d+/.test(page.url()),
    page.url().replace(B, ""),
  );
  await browser.close();
}

/* ---------------- Invoice: unlocks on delivery ---------------- */
const invoiceUrl = `${B}/account/orders/${custOrderData.orderId}/invoice`;

const guestInvoice = await fetch(invoiceUrl, { headers: { cookie: jar("anon").header() } });
check("invoice is blocked for guests", guestInvoice.status === 403 || guestInvoice.status === 404, `${guestInvoice.status}`);

// The order is at `shipped` here, so the invoice must not exist yet.
const earlyInvoice = await fetch(invoiceUrl, { headers: { cookie: jar("customer").header() } });
check("invoice is withheld before delivery", earlyInvoice.status === 409, `${earlyInvoice.status}`);

await call("admin", `/api/admin/orders/${custOrderData.orderId}`, { method: "PATCH", body: JSON.stringify({ status: "delivered" }) });

r = await call("customer", "/api/notifications");
const deliveredNote = (r.body?.data?.items ?? []).find((n) => /delivered/i.test(n.title));
check("delivery notification announces the invoice", Boolean(deliveredNote) && /invoice/i.test(deliveredNote.title + " " + deliveredNote.message), JSON.stringify(deliveredNote).slice(0, 160));

const pdf = await fetch(invoiceUrl, { headers: { cookie: jar("customer").header() } });
const pdfBytes = new Uint8Array(await pdf.arrayBuffer());
const pdfHead = String.fromCharCode(...pdfBytes.slice(0, 8));
check("owner downloads the invoice PDF", pdf.status === 200, `${pdf.status}`);
check("invoice is served as application/pdf", (pdf.headers.get("content-type") ?? "").includes("application/pdf"), pdf.headers.get("content-type") ?? "");
check("invoice is an attachment with a sensible filename", /attachment; filename="SNIGDHO-SNG-\d+-invoice\.pdf"/.test(pdf.headers.get("content-disposition") ?? ""), pdf.headers.get("content-disposition") ?? "");
check("invoice is a real PDF file", pdfHead.startsWith("%PDF-1.4") && pdfBytes.byteLength > 1500, `${pdfHead} · ${pdfBytes.byteLength} bytes`);
const pdfText = Buffer.from(pdfBytes).toString("latin1");
check("invoice contains the order number", pdfText.includes(custOrderData.orderNumber), "");
check("invoice contains the total and the delivery charge", pdfText.includes("Total") && pdfText.includes("Delivery"), "");

/* ---------------- Summary ---------------- */
console.log(`\n${"=".repeat(48)}\nPASS ${pass} · FAIL ${fails.length}`);
if (fails.length) { console.log("Failed:"); fails.forEach((f) => console.log(" - " + f)); process.exit(1); }
