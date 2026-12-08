import { chromium } from "playwright";
const BASE="http://localhost:3000"; const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const p=await (await b.newContext({viewport:{width:1440,height:950}})).newPage();
await p.goto(BASE+"/shop",{waitUntil:"load"}); await p.waitForTimeout(2000);
// the FIRST card may be above the fold; hover a card far down
const card = p.locator(".product-grid .card-reveal").nth(2);
await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
await card.hover(); await p.waitForTimeout(900);
const info = await card.evaluate((el)=>{
  const img = el.querySelector("a img");
  return { cardTransform: getComputedStyle(el).transform, imgTransform: img?getComputedStyle(img).transform:"none",
           revealParent: el.closest("[data-reveal]")?.className?.slice(0,40), revealed: !!el.closest("[data-reveal].is-revealed") };
});
console.log(JSON.stringify(info));
await p.screenshot({path:"/home/user/shots/V68-hover.png"});
await b.close();
