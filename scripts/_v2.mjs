import { chromium } from "playwright";
const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const p=await (await b.newContext({viewport:{width:1440,height:950}})).newPage();
await p.goto("http://localhost:3000/shop",{waitUntil:"load"}); await p.waitForTimeout(700);
const c=p.locator(".product-grid .card-anim").first(); await c.scrollIntoViewIfNeeded(); await p.evaluate(()=>window.scrollBy(0,-160));
for (const [i,w] of [[1,240],[2,380],[3,1400]]) { await p.waitForTimeout(w); await p.screenshot({path:`/home/user/shots/V71-wave-${i}.png`}); }
const st = await p.$$eval(".product-grid .card-anim", els=>els.slice(0,4).map(e=>{const cs=getComputedStyle(e), ph=getComputedStyle(e.querySelector(".card-photo"));return {o:cs.opacity,d:cs.transitionDelay,ph:ph.transform,clip:ph.clipPath,filter:ph.filter};}));
const box=await c.locator("a").first().boundingBox();
await p.mouse.move(box.x+box.width/2, box.y+box.height/2); await p.waitForTimeout(1100);
const hov=await c.evaluate(el=>({img:getComputedStyle(el.querySelector("a img")).scale,card:getComputedStyle(el).transform,ph:getComputedStyle(el.querySelector(".card-photo")).transform}));
console.log(JSON.stringify({st,hov}));
await b.close();
