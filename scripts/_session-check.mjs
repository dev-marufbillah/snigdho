import { chromium } from "playwright";
const B = "http://localhost:3000";
const browser = await chromium.launch({ executablePath: "/home/user/.cache/ms-playwright/chromium-1194/chrome-linux/chrome", args: ["--no-sandbox"] });

// 1) guest sees "Sign in / Register" and no bell
const guest = await browser.newContext({ viewport: { width: 390, height: 844 } });
const g = await guest.newPage();
await g.goto(`${B}/`, { waitUntil: "load" });
await g.waitForTimeout(2000);
await g.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Account menu")?.dispatchEvent(new MouseEvent("click", { bubbles: true })));
await g.waitForTimeout(600);
console.log("guest menu:", (await g.evaluate(() => [...document.querySelectorAll('[role="menu"]')].map((m) => m.innerText.replace(/\s+/g, " ").slice(0, 90)))).join(" | ") || "(no menu text)");
console.log("guest bell count:", await g.evaluate(() => document.querySelectorAll('a[href="/account/notifications"]').length));

// 2) sign in, reload a cached page, header must personalise
await g.request.post(`${B}/api/auth/login`, { data: { email: "customer@snigdho.com", password: "Customer@2026" }, headers: { origin: B } });
await g.goto(`${B}/about`, { waitUntil: "load" });
await g.waitForTimeout(2500);
const signedIn = await g.evaluate(async () => {
  const res = await fetch("/api/auth/session", { cache: "no-store" });
  return res.json();
});
console.log("session api:", JSON.stringify(signedIn.data));
await g.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Account menu")?.dispatchEvent(new MouseEvent("click", { bubbles: true })));
await g.waitForTimeout(700);
console.log("signed-in menu:", (await g.evaluate(() => [...document.querySelectorAll('[role="menu"]')].map((m) => m.innerText.replace(/\s+/g, " ").slice(0, 120)))).join(" | "));
console.log("signed-in bell:", await g.evaluate(() => document.querySelectorAll('button[aria-label*="otification"]').length));
await g.screenshot({ path: "/home/user/shots/header-signed-in.png", clip: { x: 0, y: 0, width: 390, height: 400 } });
await browser.close();
