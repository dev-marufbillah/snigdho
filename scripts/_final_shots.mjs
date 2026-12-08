import { chromium } from "playwright";
const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
// desktop: mid-sidebar filter change
const p=await (await b.newContext({viewport:{width:1366,height:768}})).newPage();
await p.goto("http://localhost:3000/shop",{waitUntil:"load"}); await p.waitForTimeout(1200);
await p.evaluate(()=>window.scrollTo(0,650)); await p.waitForTimeout(400);
await p.locator("aside button", {hasText:/^M$/}).first().click(); await p.waitForTimeout(1400);
await p.screenshot({path:"/home/user/shots/F-final-desktop.png"});
console.log("desktop", JSON.stringify(await p.evaluate(()=>({y:Math.round(window.scrollY),cards:document.querySelectorAll(".catalogue-collapse .card-anim").length,url:location.search}))));
// category page filter keeps scroll
await p.goto("http://localhost:3000/categories/men-shoes",{waitUntil:"load"}); await p.waitForTimeout(1400);
await p.evaluate(()=>window.scrollTo(0,600)); await p.waitForTimeout(400);
const y0=await p.evaluate(()=>Math.round(window.scrollY));
const sizeBtn=p.locator("aside[aria-label='Product filters'] button", {hasText:/^40$/}).first();
if (await sizeBtn.count()) { await sizeBtn.click(); await p.waitForTimeout(1400); }
console.log("category", JSON.stringify({y0, after: await p.evaluate(()=>({y:Math.round(window.scrollY),cards:document.querySelectorAll(".catalogue-collapse .card-anim").length,url:location.search}))}));
// mobile sheet
const m=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
await m.goto("http://localhost:3000/shop",{waitUntil:"load"}); await m.waitForTimeout(1200);
await m.evaluate(()=>window.scrollTo(0,520)); await m.waitForTimeout(400);
await m.evaluate(()=>{[...document.querySelectorAll("button")].filter(b=>/Filters/.test(b.textContent||""))[0].click();});
await m.waitForTimeout(900);
await m.screenshot({path:"/home/user/shots/F-final-mobile-sheet.png"});
await m.evaluate(()=>document.querySelector('div[aria-label="Filters"] button[aria-label="Brown"]').click());
await m.waitForTimeout(1800);
await m.screenshot({path:"/home/user/shots/F-final-mobile-after.png"});
console.log("mobile", JSON.stringify(await m.evaluate(()=>({y:Math.round(window.scrollY),cards:document.querySelectorAll(".catalogue-collapse .card-anim").length,url:location.search,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}))));
await b.close();
