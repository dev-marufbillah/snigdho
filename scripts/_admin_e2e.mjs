import { chromium } from "playwright";
const B = process.env.BASE || "http://localhost:3000";
const CHROME = "/home/user/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome";
const b = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 950 } });
const p = await ctx.newPage();
const errs = [];
p.on("pageerror", (e) => errs.push(String(e).slice(0, 140)));
p.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load resource/.test(m.text())) errs.push("console " + m.text().slice(0, 140)); });

await p.goto(B + "/admin/login", { waitUntil: "load" });
await p.fill('input[type="email"]', "admin@snigdho.com");
await p.fill('input[type="password"]', "Snigdho@Admin2026");
await p.click('button[type="submit"]');
await p.waitForTimeout(7000);
console.log("after login:", p.url());

const routes = ["/admin/dashboard", "/admin/products", "/admin/orders", "/admin/categories", "/admin/collections",
  "/admin/customers", "/admin/coupons", "/admin/homepage", "/admin/banners", "/admin/reviews", "/admin/messages",
  "/admin/newsletter", "/admin/shipping", "/admin/couriers", "/admin/settings", "/admin/admins", "/admin/pages",
  "/admin/activity-logs", "/admin/guide", "/admin/navigation", "/admin/testimonials", "/admin/categories/browser"];
let ok = 0;
for (const r of routes) {
  const res = await p.goto(B + r, { waitUntil: "domcontentloaded", timeout: 45000 });
  await p.waitForTimeout(400);
  const status = res?.status() ?? 0;
  const info = await p.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    h1: document.querySelector("h1,h2")?.textContent?.trim().slice(0, 32) ?? "",
    denied: /denied|not permission|slipped away/i.test(document.body.innerText.slice(0, 400)),
  }));
  const good = status < 400 && info.overflow <= 1 && !info.denied;
  if (good) ok++;
  console.log(`${good ? "PASS" : "FAIL"} ${r} · ${status} · overflow ${info.overflow} · "${info.h1}"${info.denied ? " · DENIED" : ""}`);
}
/* admin → storefront shortcut must carry the session */
await p.goto(B + "/admin/dashboard", { waitUntil: "load" }); await p.waitForTimeout(600);
const shell = await p.evaluate(async () => {
  const r = await fetch("/api/auth/session");
  return r.json().catch(() => null);
});
console.log("session after admin login:", JSON.stringify(shell?.data ?? shell));
console.log(`\n${ok}/${routes.length} admin pages clean · runtime errors ${errs.length}`);
if (errs.length) console.log(errs.slice(0, 5).join("\n"));
await b.close();
