import { chromium } from "playwright";
const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const m=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
await m.goto("http://localhost:3000/shop",{waitUntil:"load"}); await m.waitForTimeout(1200);
await m.evaluate(()=>window.scrollTo(0,700)); await m.waitForTimeout(400);
await m.evaluate(()=>{ window.__log=[]; window.addEventListener("scroll",()=>{ window.__log.push({y:Math.round(window.scrollY), sh:document.documentElement.scrollHeight, t:Math.round(performance.now())}); }); });
const btn = m.locator("button", {hasText:/Filters/}).first();
const box = await btn.boundingBox(); console.log("fab box", JSON.stringify(box));
// click without Playwright's scroll-into-view
await m.mouse.click(box.x+box.width/2, box.y+box.height/2);
await m.waitForTimeout(900);
console.log("log", JSON.stringify(await m.evaluate(()=>window.__log.slice(0,6))));
console.log("y now", await m.evaluate(()=>Math.round(window.scrollY)));
await m.screenshot({path:"/home/user/shots/F3-mobile-sheet.png"});
await b.close();
