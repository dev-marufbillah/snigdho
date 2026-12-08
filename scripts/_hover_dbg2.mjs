import { chromium } from "playwright";
const BASE="http://localhost:3000"; const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const p=await (await b.newContext({viewport:{width:1440,height:950}})).newPage();
await p.goto(BASE+"/shop",{waitUntil:"load"}); await p.waitForTimeout(2000);
const card = p.locator(".product-grid .card-reveal").nth(2);
await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(1200);
const box = await card.locator("a").first().boundingBox();
await p.mouse.move(box.x + box.width/2, box.y + box.height/2);
await p.waitForTimeout(1200);
const info = await card.evaluate((el)=>({
  hovered: el.matches(":hover"),
  imgClass: el.querySelector("a img")?.className,
  imgTransform: getComputedStyle(el.querySelector("a img")).transform,
  grid: el.closest(".product-grid") ? "in-grid" : "no-grid",
  parentReveal: !!el.closest("[data-reveal]"),
}));
console.log(JSON.stringify(info, null, 1));
await b.close();
