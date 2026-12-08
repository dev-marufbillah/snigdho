import { chromium } from "playwright";
const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const m=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
await m.goto("http://localhost:3000/shop",{waitUntil:"load"}); await m.waitForTimeout(500);
const c=m.locator(".product-grid .card-anim").first(); await c.scrollIntoViewIfNeeded(); await m.waitForTimeout(1500);
await m.screenshot({path:"/home/user/shots/V70-mobile-cards.png"});
console.log(JSON.stringify(await m.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}))));
await b.close();
