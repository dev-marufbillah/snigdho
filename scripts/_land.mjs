import { chromium } from "playwright";
const BASE="http://localhost:3000"; const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const p=await (await b.newContext({viewport:{width:1440,height:950},deviceScaleFactor:1})).newPage();
await p.goto(BASE+"/shop",{waitUntil:"load"}); await p.waitForTimeout(800);
const card = p.locator(".product-grid .card-anim").first();
await card.scrollIntoViewIfNeeded();
await p.evaluate(()=>window.scrollBy(0,-180));
for (const [i,w] of [[1,260],[2,420],[3,1400]]) { await p.waitForTimeout(w); await p.screenshot({path:`/home/user/shots/V69-land-${i}.png`}); }
const st = await p.$$eval(".product-grid .card-anim", els=>els.slice(0,8).map(e=>({o:getComputedStyle(e).opacity, d:getComputedStyle(e).transitionDelay, clip:getComputedStyle(e.querySelector(".card-photo")).clipPath.slice(0,26)})));
console.log(JSON.stringify(st));
await b.close();
