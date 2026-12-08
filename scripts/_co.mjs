import { chromium } from "playwright";
const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const ctx=await b.newContext({viewport:{width:390,height:900}});
const page=await ctx.newPage();
page.on("pageerror",e=>console.log("PAGEERROR:",String(e).slice(0,300)));
await page.goto("http://localhost:3000/login",{waitUntil:"load"});
await page.fill('input[type="email"]',"customer@snigdho.com");
await page.fill('input[type="password"]',"Customer@2026");
await page.click('button[type="submit"]'); await page.waitForTimeout(3000);
await page.goto("http://localhost:3000/product/cashmere-blend-scarf",{waitUntil:"load"}); await page.waitForTimeout(1000);
const btn=page.getByRole("button",{name:/add to bag/i}).first();
console.log("btn disabled?", await btn.isDisabled());
if (await btn.isDisabled()) { console.log("page text:", (await page.evaluate(()=>document.body.innerText)).slice(0,600).replace(/\n+/g," | ")); }
else { await btn.click(); await page.waitForTimeout(1500); }
await page.goto("http://localhost:3000/checkout",{waitUntil:"load"}); await page.waitForTimeout(2500);
console.log("checkout url:", page.url());
console.log("has name field:", await page.locator('[name="customer.name"]').count());
console.log("checkout text:", (await page.evaluate(()=>document.body.innerText)).slice(0,500).replace(/\n+/g," | "));
await b.close();
