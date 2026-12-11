import { chromium } from "playwright";
const B = process.env.BASE || "http://localhost:3000";
const CHROME = "/home/user/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome";
const routes = ["/", "/shop", "/men", "/women", "/categories", "/collections", "/new-arrivals", "/best-sellers", "/sale",
  "/about", "/contact", "/faq", "/shipping-policy", "/return-refund-policy", "/privacy-policy", "/terms-conditions",
  "/track-order", "/cart", "/checkout", "/login", "/register", "/forgot-password", "/search?q=watch", "/product/leather-strap-dress-watch",
  "/categories/watches", "/collections", "/wishlist", "/admin/login"];
const b = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
const p = await ctx.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(String(e).slice(0, 120)));
p.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load resource/i.test(m.text())) errors.push("console: " + m.text().slice(0, 120)); });
const rows = [];
for (const route of routes) {
  const res = await p.goto(B + route, { waitUntil: "domcontentloaded", timeout: 45000 });
  await p.waitForTimeout(350);
  const info = await p.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    broken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).length,
    h1: document.querySelector("h1")?.textContent?.trim().slice(0, 40) ?? "",
    empty: (document.body.innerText || "").trim().length < 120,
  }));
  const status = res?.status() ?? 0;
  const ok = status < 400 && info.overflow <= 1 && info.broken === 0 && !info.empty;
  rows.push({ route, status, ...info, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${route} · ${status} · overflow ${info.overflow} · broken ${info.broken} · "${info.h1}"`);
}
/* mobile pass on the important ones */
const m = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })).newPage();
for (const route of ["/", "/shop", "/product/leather-strap-dress-watch", "/cart", "/checkout", "/login"]) {
  await m.goto(B + route, { waitUntil: "domcontentloaded", timeout: 45000 });
  await m.waitForTimeout(400);
  const ov = await m.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log(`${ov <= 1 ? "PASS" : "FAIL"} mobile ${route} · overflow ${ov}`);
  rows.push({ route: "mobile " + route, ok: ov <= 1 });
}
console.log(`\n${rows.filter((r) => r.ok).length}/${rows.length} pages clean · runtime errors: ${errors.length}`);
if (errors.length) console.log(errors.slice(0, 6).join("\n"));
await b.close();
