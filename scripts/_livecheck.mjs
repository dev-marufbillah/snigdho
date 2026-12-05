import { chromium } from "playwright";
const BASE = "https://snigdho-eight.vercel.app";
const browser = await chromium.launch({ executablePath: "/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
const page = await ctx.newPage();

// header labels + order
await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2500);
await page.getByRole("button", { name: /open menu|menu/i }).first().click().catch(() => {});
await page.waitForTimeout(1200);
const nav = await page.evaluate(() => document.body.innerText.split("\n").filter((l) => /Fashion|Shop|Collections|About|Contact|Home/.test(l)).slice(0, 8));
console.log("mobile nav:", JSON.stringify(nav));
await page.screenshot({ path: "/home/user/shots/L-drawer.png" });

// timeline on the live track page (real order placed through the live API would pollute
// production, so just confirm the component renders its vertical stepper)
await page.goto(`${BASE}/track-order`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1500);
console.log("track overflow:", await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth)));

for (const [name, route] of [["women", "/women"], ["men", "/men"], ["collections", "/collections"]]) {
  await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2000);
  const r = await page.evaluate(() => ({
    over: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
    edits: document.body.innerText.includes("Shop the edits"),
  }));
  console.log(name, JSON.stringify(r));
  await page.screenshot({ path: `/home/user/shots/L-${name}.png` });
}
await browser.close();
